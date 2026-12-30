// Bridge the game's existing Web Share and image download buttons on iPhone.
(() => {
    'use strict'
    const bridge = window.webkit?.messageHandlers?.yaei
    if (!bridge || location.protocol !== 'yaei-local:' || location.hostname !== 'localhost') return

    const canShare = ({files = [], text, url} = {}) => files.length === 0
        ? !!(text || url)
        : files.length === 1 && files[0] instanceof Blob &&
            ['image/png', 'image/jpeg'].includes(files[0].type) && files[0].size <= 18_000_000

    function encode(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result.split(',')[1])
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
        })
    }

    async function share(data) {
        if (!canShare(data)) throw new TypeError('未対応の共有形式です。')
        const payload = {action: 'share', text: data.text || ''}
        if (data.url) payload.url = String(data.url)
        if (data.files?.length) payload.image = await encode(data.files[0])
        if (!await bridge.postMessage(payload)) throw new DOMException('キャンセルしました。', 'AbortError')
    }

    Object.defineProperties(navigator, {canShare: {value: canShare}, share: {value: share}})

    // 開発を応援する goes through Apple's in-app purchase in the app.
    Object.defineProperty(window, 'YaeiStore', {value: Object.freeze({
        info: () => bridge.postMessage({action: 'supportInfo'}),
        buy: () => bridge.postMessage({action: 'supportBuy'}),
        unfinished: () => bridge.postMessage({action: 'supportUnfinished'}),
        finish: id => bridge.postMessage({action: 'supportFinish', id: String(id)})
    })})
    if (!navigator.clipboard?.writeText) {
        Object.defineProperty(navigator, 'clipboard', {
            value: {writeText: text => bridge.postMessage({action: 'copy', text: String(text)})}
        })
    }

    // Postcards use a visible anchor. The photo book and studio click a
    // detached anchor, so those downloads never bubble through document.
    function download(anchor) {
        if (!anchor?.download || !/^(blob:|data:image\/)/.test(anchor.href)) return false
        fetch(anchor.href).then(response => response.blob()).then(file => share({files: [file]}))
            .catch(error => {
                if (error.name !== 'AbortError' && typeof notice === 'function') notice('画像を共有できませんでした。')
            })
        return true
    }
    document.addEventListener('click', event => {
        if (download(event.target.closest?.('a[download]'))) event.preventDefault()
    }, true)
    const click = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
        if (this.isConnected || !download(this)) click.call(this)
    }
})()
