const audio = document.getElementById('mainAudio');
const searchInput = document.getElementById('searchInput');
const resultsGrid = document.getElementById('resultsGrid');
const libraryGrid = document.getElementById('libraryGrid');
const playBtn = document.getElementById('playBtn');
const barFill = document.getElementById('barFill');
const likeBtn = document.getElementById('likeBtn');

let currentTrackData = null;
let library = JSON.parse(localStorage.getItem('rw_premium_lib')) || [];

// 1. Manejo de Vistas (Explorar vs Biblioteca)
function showView(view) {
    const explore = document.getElementById('exploreView');
    const libView = document.getElementById('libraryView');
    const btnExp = document.getElementById('btnExplore');
    const btnLib = document.getElementById('btnLibrary');

    if (view === 'explore') {
        explore.classList.remove('hidden');
        libView.classList.add('hidden');
        btnExp.classList.add('active');
        btnLib.classList.remove('active');
    } else {
        explore.classList.add('hidden');
        libView.classList.remove('hidden');
        btnExp.classList.remove('active');
        btnLib.classList.add('active');
        renderLibrary();
    }
}

// 2. Buscador (iTunes API)
async function searchSongs() {
    const term = searchInput.value;
    if (term.length < 3) return;

    try {
        const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=24`);
        const data = await response.json();
        
        resultsGrid.innerHTML = '';
        document.getElementById('resultsTitle').innerHTML = `<h2>Resultados para "${term}"</h2>`;

        data.results.forEach(song => {
            resultsGrid.appendChild(createSongCard(song));
        });
    } catch (e) { console.error("Error de búsqueda", e); }
}

// 3. Crear Tarjeta de Canción (Reutilizable)
function createSongCard(song) {
    const card = document.createElement('div');
    card.className = 'song-card';
    card.innerHTML = `
        <img src="${song.artworkUrl100.replace('100x100', '400x400')}">
        <span class="title">${song.trackName}</span>
        <span class="artist">${song.artistName}</span>
    `;
    card.onclick = () => loadTrack(song);
    return card;
}

// 4. Reproducción
function loadTrack(song) {
    currentTrackData = song;
    audio.src = song.previewUrl;
    audio.play();

    // Actualizar Barra Jugador
    document.getElementById('trackTitle').innerText = song.trackName;
    document.getElementById('trackArtist').innerText = song.artistName;
    document.getElementById('trackImg').src = song.artworkUrl100;
    playBtn.innerText = "⏸";
    
    updateLikeStatus();
}

// 5. Gestión de Biblioteca
likeBtn.onclick = () => {
    if (!currentTrackData) return;
    
    const index = library.findIndex(s => s.trackId === currentTrackData.trackId);
    if (index === -1) {
        library.push(currentTrackData);
    } else {
        library.splice(index, 1);
    }
    
    localStorage.setItem('rw_premium_lib', JSON.stringify(library));
    updateLikeStatus();
    if (!document.getElementById('libraryView').classList.contains('hidden')) {
        renderLibrary();
    }
};

function renderLibrary() {
    libraryGrid.innerHTML = '';
    if (library.length === 0) {
        libraryGrid.innerHTML = `<p style="color:gray">Aún no tienes canciones guardadas.</p>`;
        return;
    }
    library.forEach(song => {
        libraryGrid.appendChild(createSongCard(song));
    });
}

function updateLikeStatus() {
    const isSaved = library.some(s => s.trackId === currentTrackData?.trackId);
    likeBtn.innerText = isSaved ? "❤️" : "♡";
    likeBtn.classList.toggle('active', isSaved);
}

// Controles de Audio
playBtn.onclick = () => {
    if (!audio.src) return;
    if (audio.paused) { audio.play(); playBtn.innerText = "⏸"; }
    else { audio.pause(); playBtn.innerText = "▶"; }
};

audio.ontimeupdate = () => {
    const progress = (audio.currentTime / audio.duration) * 100;
    barFill.style.width = progress + "%";
    document.getElementById('timeCurr').innerText = formatTime(audio.currentTime);
};

function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

document.getElementById('volRange').oninput = (e) => { audio.volume = e.target.value; };

// Debounce para búsqueda
let timer;
searchInput.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(searchSongs, 500);
};

// Iniciar
renderLibrary();