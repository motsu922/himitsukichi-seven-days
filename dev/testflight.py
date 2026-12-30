"""YAEI's macOS runner. Default verification builds never read signing material."""
import base64
import datetime
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import secrets
import shlex
import signal
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid

BUNDLE = "jp.motsu922.yaei"
REPO = "motsu922/himitsukichi-seven-days"
SECRETS = ("ASC_ISSUER_ID", "ASC_KEY_ID", "ASC_PRIVATE_KEY_BASE64",
           "CERTIFICATE_P12_BASE64", "CERTIFICATE_PASSWORD", "PROVISION_PROFILE_BASE64")


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def private(label, *args):
    """Do not forward user names, app credentials or raw signing logs to public Actions."""
    result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode and args[0] == "xcodebuild":
        # Log only known, non-identifying diagnostics in this public workflow.
        text = (result.stderr + result.stdout).decode(errors="replace").lower()
        for marker in (
            "errsecinternalcomponent", "user interaction is not allowed", "unable to build chain",
            "no signing certificate", "no profiles", "no profile for team", "no profile", "no valid", "does not include", "requires a provisioning profile",
            "doesn't include signing certificate", "doesn't support", "has expired", "invalid signature",
            "conflicting provisioning", "doesn't match", "provisioning profile", "signing identity",
            "resource fork", "unsealed contents", "code object is not signed", "cannot be read",
            "command codesign failed", "command swiftcompile failed", "swift compiler error",
            "failed to build module", "build input file cannot be found", "multiple commands produce",
            "failed to read asset tags", "actool", "no such module", "swiftfrontend",
            "failed to generate", "missing required icon", "invalid bundle", "validation failed",
            "asset validation", "upload failed", "failed to authenticate", "not authorized",
            "access denied", "not permitted", "not allowed", "not found", "unauthorized",
            "could not find", "error itms", "agreement", "connection timed out", "no space left",
            "developer account", "distribution certificate", "no accounts", "incorrect team",
            "could not locate", "bundle version", "already been used", "exportarchive",
        ):
            if marker in text:
                print("Xcode diagnostic:", marker, flush=True)
        for location in sorted(set(re.findall(r"(?:yaeiapp|gamecontroller|gameresources|nativeactions)\.swift:\d+:\d+: error:", text))):
            print("Xcode source:", location, flush=True)
        for code in sorted(set(re.findall(r"(?:itms-|asset validation failed \()\d{4,6}", text))):
            print("Xcode status:", code, flush=True)
    require(result.returncode == 0, f"{label} failed (exit {result.returncode}).")
    return result.stdout


def profile_details(data):
    p = plistlib.loads(data)
    ent = p["Entitlements"]
    team = p["TeamIdentifier"][0]
    require(re.fullmatch("[A-Z0-9]{10}", team) and
            ent.get("com.apple.developer.team-identifier") == team,
            "Invalid team in provisioning profile.")
    require(ent.get("application-identifier") == team + "." + BUNDLE,
            "An explicit App Store Connect profile for " + BUNDLE + " is required.")
    require("iOS" in p["Platform"] and not p.get("ProvisionedDevices") and
            not p.get("ProvisionsAllDevices") and not ent.get("get-task-allow") and
            ent.get("beta-reports-active") is True, "Expected an iOS App Store distribution profile.")
    require(p["ExpirationDate"].replace(tzinfo=datetime.timezone.utc) >
            datetime.datetime.now(datetime.timezone.utc), "Provisioning profile has expired.")
    return team, str(uuid.UUID(p["UUID"])).upper(), p["DeveloperCertificates"]


def distribution_identity(chain, certificates, team):
    # Apple's security tool and Xcode identify an installed signing identity by its SHA-1 fingerprint.
    identities = private("Locate signing identity", "security", "find-identity",
                         "-v", "-p", "codesigning", chain).decode()
    for cert in certificates:
        digest = hashlib.sha1(cert).hexdigest().upper()
        if re.search(rf'{digest} "(?:Apple|iPhone) Distribution: .+ \({team}\)"', identities):
            return digest
    raise SystemExit("The P12 must include an Apple or iPhone Distribution identity matching the profile and team.")


def export_options(team, profile_id, identity, *, mode="upload"):
    require(mode in ("upload", "store"), "Unknown upload destination.")
    return dict(method="app-store-connect", destination="upload", teamID=team,
                testFlightInternalTestingOnly=mode == "upload", manageAppVersionAndBuildNumber=False,
                signingStyle="manual", signingCertificate=identity,
                provisioningProfiles={BUNDLE: profile_id})


def check_app(app, version):
    info = plistlib.loads((app / "Info.plist").read_bytes())
    require(info["CFBundleIdentifier"] == BUNDLE and info["CFBundleVersion"] == version
            and info["DTPlatformName"] == "iphoneos", "Unexpected Release build metadata.")
    for path in ("YAEI", "Game/index.html", "Game/assets/three.min.js", "Game/ui.js",
                 "Game/firebase-app.js", "Game/firebase-auth.js", "Game/firebase-firestore.js",
                 "Game/firebase-LICENSE.txt", "PrivacyInfo.xcprivacy"):
        require((app / path).is_file(), "iPhone bundle is incomplete.")


def asc_token(api_key, key_id, issuer):
    # ES256 token for the App Store Connect API, signed with the key already
    # used for the upload. openssl returns DER; the token needs raw r||s.
    def b64(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=")
    now = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
    head = b64(json.dumps({"alg": "ES256", "kid": key_id, "typ": "JWT"}).encode())
    body = b64(json.dumps({"iss": issuer, "iat": now, "exp": now + 1100,
                           "aud": "appstoreconnect-v1"}).encode())
    der = subprocess.run(["openssl", "dgst", "-sha256", "-sign", api_key], input=head + b"." + body,
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True).stdout
    require(der[0] == 0x30 and der[2] == 0x02, "Unexpected signature format.")
    r_len = der[3]
    r = der[4:4 + r_len]
    require(der[4 + r_len] == 0x02, "Unexpected signature format.")
    s = der[6 + r_len:6 + r_len + der[5 + r_len]]
    raw = r.lstrip(b"\0").rjust(32, b"\0") + s.lstrip(b"\0").rjust(32, b"\0")
    return (head + b"." + body + b"." + b64(raw)).decode()


def report_processing(api_key, key_id, issuer, version, *, minutes=15):
    """Print Apple's processing and TestFlight state for this and recent builds.

    Reading only. Never fails the run: the upload has already finished.
    """
    def get(path):
        request = urllib.request.Request("https://api.appstoreconnect.apple.com" + path,
                                         headers={"Authorization": "Bearer " + asc_token(api_key, key_id, issuer)})
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)

    try:
        apps = get("/v1/apps?filter[bundleId]=" + BUNDLE + "&fields[apps]=bundleId")["data"]
        require(apps, "App not found in App Store Connect.")
        app = apps[0]["id"]
        query = ("/v1/builds?filter[app]=" + app + "&sort=-uploadedDate&limit=8"
                 "&fields[builds]=version,processingState,uploadedDate,expired,buildBetaDetail"
                 "&include=buildBetaDetail&fields[buildBetaDetails]=internalBuildState")
        deadline = time.monotonic() + minutes * 60
        while True:
            data = get(query)
            beta = {item["id"]: item["attributes"].get("internalBuildState")
                    for item in data.get("included", []) if item["type"] == "buildBetaDetails"}
            rows = []
            for build in data["data"]:
                a = build["attributes"]
                link = (build.get("relationships", {}).get("buildBetaDetail", {}).get("data") or {}).get("id")
                rows.append((a.get("version"), a.get("processingState"), beta.get(link), a.get("expired"),
                             (a.get("uploadedDate") or "")[:16]))
            mine = next((row for row in rows if row[0] == version), None)
            settled = mine and mine[1] != "PROCESSING" and mine[2] not in (None, "PROCESSING")
            if settled or time.monotonic() > deadline:
                break
            time.sleep(60)
        print("App Store Connect builds (version, processing, TestFlight internal, expired, uploaded UTC):")
        for row in rows:
            print("  " + "  ".join(str(value) for value in row), flush=True)
        if not mine:
            print(f"Build {version} is not listed yet. Apple may still be receiving it.")
        elif not settled:
            print(f"Build {version} is still processing after {minutes} minutes.")
    except Exception as error:  # Reading the state is a courtesy; keep the upload's success.
        print("Could not read the processing state: " + type(error).__name__, flush=True)


def upload(folder, build, version, *, mode):
    # Remove the six inputs from the environment before launching any subprocess.
    keys = {name: os.environ.pop(name, "") for name in SECRETS}
    missing = [name for name in SECRETS if not keys[name]]
    require(not missing, "Missing repository secrets: " + ", ".join(missing))
    issuer = str(uuid.UUID(keys["ASC_ISSUER_ID"].strip()))
    key_id = keys["ASC_KEY_ID"].strip()
    require(re.fullmatch("[A-Z0-9]{10}", key_id), "Invalid App Store Connect API key ID.")
    capability = subprocess.run(["xcodebuild", "-help"], stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT).stdout
    require(b"testFlightInternalTestingOnly" in capability, "This Xcode cannot restrict the upload.")

    def decode(name, dest):
        raw = base64.b64decode("".join(keys[name].split()), validate=True)
        require(raw, "Empty data in " + name)
        dest.write_bytes(raw)
        return dest

    mobile = decode("PROVISION_PROFILE_BASE64", folder / "YAEI.mobileprovision")
    team, profile_id, certs = profile_details(private("Decode profile", "security", "cms", "-D", "-i", mobile))
    profile_name = "YAEI AppStore iOS"
    require(plistlib.loads(private("Read profile name", "security", "cms", "-D", "-i", mobile))["Name"]
            == profile_name, "Wrong profile name.")
    p12 = decode("CERTIFICATE_P12_BASE64", folder / "distribution.p12")
    api_key = decode("ASC_PRIVATE_KEY_BASE64", folder / f"AuthKey_{key_id}.p8")
    require(b"BEGIN PRIVATE KEY" in api_key.read_bytes(), "Invalid App Store Connect private key.")
    archive = folder / "YAEI.xcarchive"
    chain = folder / "signing.keychain-db"
    password = secrets.token_hex(32)
    search = ("security", "list-keychains", "-d", "user")
    original = shlex.split(private("Read keychain search list", *search).decode())
    installed = []
    try:
        for path in ("Library/Developer/Xcode/UserData/Provisioning Profiles",
                     "Library/MobileDevice/Provisioning Profiles"):
            profiles = Path.home() / path
            profiles.mkdir(exist_ok=True, parents=True)
            target = profiles / (profile_id + ".mobileprovision")
            if target.resolve() in installed:
                continue
            require(not target.exists(), "Refusing to overwrite an existing provisioning profile.")
            target.write_bytes(mobile.read_bytes())
            installed.append(target.resolve())
        private("Create temporary keychain", "security", "create-keychain", "-p", password, chain)
        private("Set lock timeout", "security", "set-keychain-settings", "-lut", "2100", chain)
        private("Unlock temporary keychain", "security", "unlock-keychain", "-p", password, chain)
        private("Import distribution certificate", "security", "import", p12, "-k", chain,
                "-f", "pkcs12", "-P", keys["CERTIFICATE_PASSWORD"], "-T", "/usr/bin/codesign")
        private("Enable Apple signing tools", "security", "set-key-partition-list",
                "-S", "apple-tool:,apple:,codesign:", "-s", "-k", password, chain)
        private("Select temporary keychain", *search, "-s", chain, *original)
        identity = distribution_identity(chain, certs, team)
        print("Archiving signed YAEI for iPhone.", flush=True)
        private("Archive", *build, "-archivePath", archive, "CODE_SIGN_STYLE=Manual",
                f"DEVELOPMENT_TEAM={team}", f"CODE_SIGN_IDENTITY={identity}",
                f"PROVISIONING_PROFILE_SPECIFIER={profile_name}", f"PROVISIONING_PROFILE={profile_id}",
                f"OTHER_CODE_SIGN_FLAGS=--keychain {chain}", "archive")
        app = archive / "Products/Applications/YAEI.app"
        check_app(app, version)
        private("Verify archive signature", "codesign", "--verify", "--strict", app)
        options = folder / "ExportOptions.plist"
        options.write_bytes(plistlib.dumps(export_options(team, profile_name, identity, mode=mode)))
        kind = "internal TestFlight only" if mode == "upload" else "App Store eligible"
        print(f"Uploading to App Store Connect ({kind}).", flush=True)
        private("App Store Connect upload", "xcodebuild", "-exportArchive", "-archivePath", archive,
                "-exportOptionsPlist", options, "-exportPath", folder / "export",
                "-authenticationKeyPath", api_key, "-authenticationKeyID", key_id,
                "-authenticationKeyIssuerID", issuer)
        print("Upload finished. Check processing in App Store Connect. No review request or release.")
        report_processing(api_key, key_id, issuer, version)
    finally:
        for item in installed:
            item.unlink(missing_ok=True)
        for command in ((*search, "-s", *original), ("security", "delete-keychain", chain)):
            subprocess.run(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    mode = sys.argv[1:]
    require(mode in (["verify"], ["upload"], ["store"]), "Expected verify, upload or store.")
    require(os.getenv("GITHUB_REPOSITORY") == REPO and os.getenv("GITHUB_REF") == "refs/heads/main"
            and os.getenv("GITHUB_EVENT_NAME") == "workflow_dispatch", "Dispatch on main only.")
    run, retry = int(os.environ["GITHUB_RUN_NUMBER"]), int(os.environ["GITHUB_RUN_ATTEMPT"])
    require(0 < run < 10000 and 0 < retry < 100, "Check build number range.")
    version = f"{run}.{retry}"
    print(f"Release iPhone build {version}", flush=True)
    os.umask(0o077)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    with tempfile.TemporaryDirectory(prefix="yaei-", dir=os.environ["RUNNER_TEMP"]) as path:
        folder = Path(path)
        build = ["xcodebuild", "-quiet", "-project", "ios/YAEI.xcodeproj", "-scheme", "YAEI",
                 "-configuration", "Release", "-destination", "generic/platform=iOS",
                 "-derivedDataPath", folder / "Derived", f"CURRENT_PROJECT_VERSION={version}"]
        if mode == ["verify"]:
            subprocess.run([*build, "CODE_SIGNING_ALLOWED=NO", "build"], check=True)
            check_app(folder / "Derived/Build/Products/Release-iphoneos/YAEI.app", version)
            print("Unsigned Release build verified. No upload.")
        else:
            upload(folder, build, version, mode=mode[0])


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, plistlib.InvalidFileException, OSError, subprocess.SubprocessError) as error:
        raise SystemExit("Build inputs or tool execution failed: " + type(error).__name__)
