document.addEventListener('DOMContentLoaded', () => {
    const videoUrlInput = document.getElementById('videoUrl');
    const searchBtn = document.getElementById('searchBtn');
    const statusMsg = document.getElementById('statusMsg');
    const loader = document.getElementById('loader');
    const playerSection = document.getElementById('playerSection');
    const mainPlayer = document.getElementById('mainPlayer');
    const videoTitle = document.getElementById('videoTitle');
    const videoAuthor = document.getElementById('videoAuthor');
    const videoDuration = document.getElementById('videoDuration');
    const downloadLinks = document.getElementById('downloadLinks');

    searchBtn.addEventListener('click', handleSearch);
    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });

    async function handleSearch() {
        const url = videoUrlInput.value.trim();
        if (!url) {
            showError('Please enter a valid URL.');
            return;
        }

        // Reset UI
        showError('');
        playerSection.classList.add('hidden');
        loader.classList.remove('hidden');
        mainPlayer.pause();
        mainPlayer.src = "";

        try {
            const response = await fetch('/api/info', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url: url })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch video info');
            }

            updatePlayer(data);

        } catch (error) {
            console.error(error);
            showError('Could not process this video. Please try a different link.');
        } finally {
            loader.classList.add('hidden');
        }
    }

    function updatePlayer(data) {
        // Set Video Player
        // Prefer stream_url (proxy) if available to ensure playback on generic sites,
        // otherwise default to the first format logic.
        // But app.py sends 'stream_url' which proxies the best format.
        if (data.stream_url) {
            mainPlayer.src = data.stream_url;
            mainPlayer.poster = data.thumbnail || '';
            mainPlayer.load();
        } else if (data.url) {
            mainPlayer.src = data.url;
            mainPlayer.poster = data.thumbnail || '';
            mainPlayer.load();
        } else {
            showError('Stream not available directly, but downloads might work.');
        }

        // Set Info
        videoTitle.textContent = data.title;
        videoAuthor.innerHTML = `<i class="fa-solid fa-user"></i> ${data.uploader}`;
        videoDuration.innerHTML = `<i class="fa-solid fa-clock"></i> ${formatDuration(data.duration)}`;

        // Set Downloads
        downloadLinks.innerHTML = '';
        data.formats.forEach(fmt => {
            const a = document.createElement('a');
            a.href = fmt.url;
            a.className = 'download-item';
            a.target = '_blank';
            if (!fmt.url.includes('/stream/')) {
                a.download = ''; // Only hint download for direct links
            }

            const quality = fmt.resolution !== 'Unknown' ? fmt.resolution : fmt.format_id;
            const size = fmt.filesize ? formatBytes(fmt.filesize) : 'N/A';

            a.innerHTML = `
                <span class="quality">${quality}</span>
                <span class="meta">${fmt.ext.toUpperCase()} • ${size}</span>
            `;

            downloadLinks.appendChild(a);
        });

        playerSection.classList.remove('hidden');
    }

    function showError(msg) {
        statusMsg.textContent = msg;
    }

    function formatDuration(seconds) {
        if (!seconds) return '00:00';
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    function formatBytes(bytes, decimals = 2) {
        if (!+bytes) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    }
});
