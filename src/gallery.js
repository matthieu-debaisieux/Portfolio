// Galerie "Aperçu du projet" : toutes les images ont le même cadre (voir les classes
// dans le HTML). Quand une image dépasse de son cadre, on peut la faire glisser
// (souris, doigt ou flèches du clavier) pour voir le reste au lieu de la réduire.
// Un bouton en bas à droite de chaque image l'ouvre en grand.

const frames = document.querySelectorAll('[data-pan]')

// ---------- Vue en grand (une seule fenêtre partagée par toutes les images) ----------
let viewer = null

function getViewer() {
    if (viewer) return viewer
    const dialog = document.createElement('dialog')
    dialog.className =
        'm-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm'
    dialog.innerHTML = `
        <figure class="flex flex-col items-center gap-3">
            <img class="max-h-[85vh] max-w-[95vw] rounded-lg object-contain shadow-2xl" alt="">
            <figcaption class="text-sm text-slate-300"></figcaption>
        </figure>
        <button type="button" aria-label="Fermer l'image"
            class="fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/25">✕</button>`
    // Fermer : bouton, clic à côté de l'image, ou touche Échap (géré par <dialog>)
    dialog.querySelector('button').addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog || e.target.tagName === 'FIGURE') dialog.close()
    })
    document.body.append(dialog)
    viewer = dialog
    return dialog
}

function openViewer(img) {
    const dialog = getViewer()
    const big = dialog.querySelector('img')
    big.src = img.currentSrc || img.src
    big.alt = img.alt
    const caption = img.closest('figure')?.querySelector('figcaption')?.textContent ?? ''
    dialog.querySelector('figcaption').textContent = caption
    dialog.showModal()
}

frames.forEach((frame) => {
    const img = frame.querySelector('img')
    if (!img) return

    // Position affichée, en % (comme object-position) : 50 % = centré
    const pos = { x: 50, y: 50 }
    // Débordement de l'image par rapport au cadre, en pixels
    let overflow = { x: 0, y: 0 }
    let hint = null

    const apply = () => {
        img.style.objectPosition = `${pos.x}% ${pos.y}%`
    }

    const measure = () => {
        if (!img.naturalWidth) return
        const fw = frame.clientWidth
        const fh = frame.clientHeight
        // Même calcul que object-fit: cover
        const scale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight)
        overflow = {
            x: Math.max(0, img.naturalWidth * scale - fw),
            y: Math.max(0, img.naturalHeight * scale - fh),
        }
        // Si l'image dépasse à peine (moins de 10 % du cadre), on l'affiche
        // entière au lieu de la rendre déplaçable
        if (overflow.x < fw * 0.1) overflow.x = 0
        if (overflow.y < fh * 0.1) overflow.y = 0
        const pannable = overflow.x > 1 || overflow.y > 1
        img.style.objectFit = pannable ? 'cover' : 'contain'
        frame.classList.toggle('cursor-grab', pannable)
        // Sur mobile : on laisse le navigateur gérer le défilement de la page
        // dans la direction où l'image ne bouge pas
        frame.style.touchAction = overflow.y > 1 ? 'none' : 'pan-y'
        frame.tabIndex = pannable ? 0 : -1

        if (pannable && !hint) {
            hint = document.createElement('span')
            hint.className =
                'pointer-events-none absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white/90 transition-opacity duration-300'
            hint.textContent = overflow.y > overflow.x ? '↕ Glisser pour explorer' : '↔ Glisser pour explorer'
            hint.setAttribute('aria-hidden', 'true')
            frame.append(hint)
        } else if (!pannable && hint) {
            hint.remove()
            hint = null
        }
    }

    // Déplace l'image de dx/dy pixels écran
    const moveBy = (dx, dy) => {
        if (overflow.x > 1) pos.x = Math.min(100, Math.max(0, pos.x - (dx / overflow.x) * 100))
        if (overflow.y > 1) pos.y = Math.min(100, Math.max(0, pos.y - (dy / overflow.y) * 100))
        apply()
    }

    let drag = null
    frame.addEventListener('pointerdown', (e) => {
        if (overflow.x <= 1 && overflow.y <= 1) return
        drag = { x: e.clientX, y: e.clientY }
        frame.setPointerCapture(e.pointerId)
        frame.classList.replace('cursor-grab', 'cursor-grabbing')
        if (hint) hint.classList.add('opacity-0')
    })
    frame.addEventListener('pointermove', (e) => {
        if (!drag) return
        moveBy(e.clientX - drag.x, e.clientY - drag.y)
        drag = { x: e.clientX, y: e.clientY }
    })
    const stop = () => {
        drag = null
        frame.classList.replace('cursor-grabbing', 'cursor-grab')
    }
    frame.addEventListener('pointerup', stop)
    frame.addEventListener('pointercancel', stop)

    frame.addEventListener('keydown', (e) => {
        const step = 40
        const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
        if (!moves[e.key]) return
        e.preventDefault()
        moveBy(...moves[e.key])
        if (hint) hint.classList.add('opacity-0')
    })

    // Bouton "agrandir" en bas à droite
    const expand = document.createElement('button')
    expand.type = 'button'
    expand.setAttribute('aria-label', `Afficher en grand : ${img.alt}`)
    expand.title = 'Afficher en grand'
    expand.className =
        'absolute bottom-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-black/60 text-white/90 transition hover:scale-110 hover:bg-[#122ac9]'
    expand.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>'
    // Le bouton ne doit pas déclencher le glisser de l'image
    expand.addEventListener('pointerdown', (e) => e.stopPropagation())
    expand.addEventListener('click', () => openViewer(img))
    frame.append(expand)

    apply()
    if (img.complete) measure()
    else img.addEventListener('load', measure)
    new ResizeObserver(measure).observe(frame)
})
