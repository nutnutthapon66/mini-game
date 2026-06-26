// ===== DOM refs =====
const grid = document.getElementById('grid');
const multiImageInput = document.getElementById('multiImageInput');
const backgroundImg = document.getElementById('background-img');
const imageCounter = document.getElementById('image-counter');
const gameContainer = document.getElementById('game-container');
const dropzoneHint = document.getElementById('dropzone-hint');
const progressText = document.getElementById('progress-text');
const progressPill = document.getElementById('progress-pill');
const toastEl = document.getElementById('toast');

// ===== State =====
const TILE_COUNT = 20;
let images = [];
let currentImageIndex = -1;

// ===== Toast helper (lightweight, non-blocking) =====
let toastTimer = null;
function showToast(message, type = '') {
    toastEl.textContent = message;
    toastEl.className = 'toast show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.className = 'toast';
    }, 1600);
}

// ===== Grid / Tiles =====
function createGrid() {
    grid.innerHTML = '';
    for (let i = 1; i <= TILE_COUNT; i++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.innerText = i;
        tile.addEventListener('click', () => revealTile(tile));
        grid.appendChild(tile);
    }
    updateProgress();
}

function revealTile(tile) {
    if (tile.classList.contains('hidden')) return;
    tile.classList.add('hidden');
    updateProgress();
}

function revealAll() {
    const tiles = grid.querySelectorAll('.tile');
    tiles.forEach(tile => tile.classList.add('hidden'));
    updateProgress();
    showToast('เปิดทั้งหมดแล้ว', 'success');
}

// ===== Progress =====
function updateProgress() {
    const total = grid.children.length;
    const revealed = grid.querySelectorAll('.tile.hidden').length;
    progressText.textContent = `${revealed}/${total}`;
    progressPill.classList.add('bump');
    setTimeout(() => progressPill.classList.remove('bump'), 300);
}

// ===== Image counter =====
function updateImageCounter() {
    if (images.length > 0) {
        imageCounter.textContent = `${currentImageIndex + 1}/${images.length}`;
    } else {
        imageCounter.textContent = '—';
    }
}

// ===== Image loading (file input) =====
multiImageInput.addEventListener('change', (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
        loadImages(Array.from(files));
    }
});

function loadImages(files) {
    images = [];
    currentImageIndex = -1;
    let loaded = 0;

    files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = () => {
            images[index] = reader.result;
            loaded++;
            if (loaded === files.length) {
                currentImageIndex = 0;
                showImage(currentImageIndex);
                gameContainer.classList.add('has-image');
                showToast(`โหลดภาพแล้ว ${files.length} รูป`, 'success');
                updateImageCounter();
                resetTiles();
            }
        };
        reader.readAsDataURL(file);
    });
}

function showImage(index) {
    if (index >= 0 && index < images.length) {
        backgroundImg.src = images[index];
    }
}

function nextImage() {
    if (images.length === 0) { showToast('ยังไม่มีภาพ', 'error'); return; }
    currentImageIndex = (currentImageIndex + 1) % images.length;
    showImage(currentImageIndex);
    updateImageCounter();
    resetTiles();
}

function previousImage() {
    if (images.length === 0) { showToast('ยังไม่มีภาพ', 'error'); return; }
    currentImageIndex = (currentImageIndex - 1 + images.length) % images.length;
    showImage(currentImageIndex);
    updateImageCounter();
    resetTiles();
}

// ===== Reset / Clear (fixed logic) =====
function resetTiles() {
    createGrid();
}

function clearAll() {
    images = [];
    currentImageIndex = -1;
    backgroundImg.src = '';
    gameContainer.classList.remove('has-image');
    createGrid();
    updateImageCounter();
    showToast('ล้างข้อมูลแล้ว', 'success');
}

// ===== Drag & Drop =====
['dragenter', 'dragover'].forEach(evt => {
    gameContainer.addEventListener(evt, (e) => {
        e.preventDefault();
        gameContainer.classList.add('dragover');
    });
});

['dragleave', 'drop'].forEach(evt => {
    gameContainer.addEventListener(evt, (e) => {
        e.preventDefault();
        gameContainer.classList.remove('dragover');
    });
});

gameContainer.addEventListener('drop', (e) => {
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length > 0) {
        loadImages(files);
    } else {
        showToast('กรุณาวางไฟล์รูปภาพเท่านั้น', 'error');
    }
});

// ===== Fullscreen =====
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        gameContainer.requestFullscreen?.();
    } else {
        document.exitFullscreen?.();
    }
}

// ===== Keyboard =====
let numberInput = '';
let inputTimeout = null;

document.addEventListener('keydown', (e) => {
    // Number input: build multi-digit tile number
    if (e.key >= '0' && e.key <= '9') {
        // Prevent leading zero confusion
        if (numberInput === '' && e.key === '0') {
            showToast('กรุณาพิมพ์เลข 1–20', 'error');
            return;
        }
        numberInput += e.key;
        clearTimeout(inputTimeout);
        inputTimeout = setTimeout(() => {
            const num = parseInt(numberInput, 10);
            numberInput = '';
            if (num >= 1 && num <= TILE_COUNT) {
                const tile = grid.querySelector(`.tile:nth-child(${num})`);
                if (tile && !tile.classList.contains('hidden')) {
                    tile.classList.add('flash');
                    setTimeout(() => tile.classList.remove('flash'), 500);
                    tile.click();
                }
            } else {
                showToast('หมายเลขต้องอยู่ระหว่าง 1–20', 'error');
            }
        }, 700);
        return;
    }

    // Other shortcuts (ignore if typing in an input/textarea)
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.key) {
        case 'ArrowRight': e.preventDefault(); nextImage(); break;
        case 'ArrowLeft':  e.preventDefault(); previousImage(); break;
        case ' ':          e.preventDefault(); revealAll(); break;
        case 'r':
        case 'R':          resetTiles(); showToast('ปิดช่องใหม่แล้ว'); break;
        case 'f':
        case 'F':          toggleFullscreen(); break;
        case 'Escape':
            if (!document.fullscreenElement && numberInput === '') {
                clearAll();
            }
            break;
    }
});

// ===== Init =====
createGrid();
updateImageCounter();