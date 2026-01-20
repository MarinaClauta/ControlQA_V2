// =================================================================
// MÓDULO: VIDEO FRAME EXTRACTOR
// =================================================================

/**
 * Inicializa a tela de Video Frame Extractor
 */
export function initVideoFrameExtractor() {
    const section = document.getElementById('view-video-frame-extractor');
    if (!section) return;

    const fileInput = document.getElementById('vfe-video-input');
    const uploadArea = document.getElementById('vfe-upload-area');
    const videoMeta = document.getElementById('vfe-video-meta');
    const videoPreview = document.getElementById('vfe-video-preview');
    const currentTimeEl = document.getElementById('vfe-current-time');
    const durationEl = document.getElementById('vfe-duration');
    const intervalInput = document.getElementById('vfe-interval');
    const resolutionSelect = document.getElementById('vfe-resolution');
    const extractButton = document.getElementById('vfe-extract');
    const statusEl = document.getElementById('vfe-status');
    const framesGrid = document.getElementById('vfe-frames-grid');
    const framesEmpty = document.getElementById('vfe-frames-empty');
    const frameCounter = document.getElementById('vfe-frame-counter');
    const clearButton = document.getElementById('vfe-clear');
    const downloadSelectedButton = document.getElementById('vfe-download-selected');
    const smartModeCheckbox = document.getElementById('vfe-smart-mode');

    if (!fileInput || !uploadArea || !videoPreview || !intervalInput || !resolutionSelect || !extractButton) {
        return;
    }

    let currentFile = null;
    let frames = [];

    const formatTime = (seconds) => {
        if (!Number.isFinite(seconds)) return '00:00';
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const setStatus = (message, type = 'info') => {
        if (!statusEl) return;
        statusEl.textContent = message || '';
        statusEl.className = 'text-xs min-h-[1.5rem] ' + (type === 'error'
            ? 'text-red-400'
            : type === 'success'
                ? 'text-emerald-400'
                : 'text-slate-500');
    };

    const updateFrameCounter = () => {
        if (!frameCounter) return;
        const total = frames.length;
        const selected = frames.filter(f => f.selected).length;
        if (!total) {
            frameCounter.textContent = 'Nenhum frame ainda';
        } else {
            frameCounter.textContent = `${selected} selecionado(s) de ${total} frame(s)`;
        }
        if (downloadSelectedButton) {
            downloadSelectedButton.disabled = selected === 0;
        }
    };

    const renderFrames = () => {
        if (!framesGrid || !framesEmpty) return;
        framesGrid.innerHTML = '';
        if (!frames.length) {
            framesEmpty.classList.remove('hidden');
            framesGrid.classList.add('hidden');
            updateFrameCounter();
            return;
        }
        framesEmpty.classList.add('hidden');
        framesGrid.classList.remove('hidden');

        frames.forEach((frame, index) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = [
                'group relative overflow-hidden rounded-xl border text-left transition-all duration-200',
                frame.selected
                    ? 'border-indigo-400 bg-slate-900/80 ring-2 ring-indigo-500/60'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-600 hover:bg-slate-900'
            ].join(' ');

            const img = document.createElement('img');
            img.src = frame.dataUrl;
            img.alt = `Frame em ${formatTime(frame.time)}`;
            img.className = 'w-full aspect-video object-cover';

            const overlay = document.createElement('div');
            overlay.className = [
                'pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent',
                'flex flex-col justify-end'
            ].join(' ');

            const info = document.createElement('div');
            info.className = 'p-2 flex items-center justify-between gap-2 text-[11px] text-slate-300';
            info.innerHTML = `
                <span class="font-medium">${formatTime(frame.time)}</span>
                <span class="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] text-slate-300">
                    <span class="h-1.5 w-1.5 rounded-full ${frame.selected ? 'bg-emerald-400' : 'bg-slate-500'}"></span>
                    ${frame.selected ? 'Selecionado' : 'Clique para selecionar'}
                </span>
            `;

            overlay.appendChild(info);
            card.appendChild(img);
            card.appendChild(overlay);

            card.addEventListener('click', () => {
                frame.selected = !frame.selected;
                renderFrames();
            });

            framesGrid.appendChild(card);
        });

        updateFrameCounter();
    };

    const resetAll = () => {
        currentFile = null;
        frames = [];
        if (videoPreview) {
            videoPreview.removeAttribute('src');
            videoPreview.load();
        }
        if (videoMeta) {
            videoMeta.textContent = '';
            videoMeta.classList.add('hidden');
        }
        if (durationEl) durationEl.textContent = '00:00';
        if (currentTimeEl) currentTimeEl.textContent = '00:00';
        if (extractButton) extractButton.disabled = true;
        renderFrames();
        setStatus('');
    };

    const handleFile = (file) => {
        if (!file) return;
        if (!file.type.startsWith('video/')) {
            setStatus('Por favor, selecione um arquivo de vídeo válido.', 'error');
            return;
        }
        currentFile = file;
        const url = URL.createObjectURL(file);
        videoPreview.src = url;
        videoPreview.load();

        if (videoMeta) {
            const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
            videoMeta.textContent = `${file.name} • ${sizeMB} MB`;
            videoMeta.classList.remove('hidden');
        }

        extractButton.disabled = false;
        setStatus('Vídeo carregado. Aguarde carregar a timeline para extrair os frames.');
    };

    // Upload via clique
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            handleFile(file);
        }
    });

    // Drag & drop básico na área de upload
    if (uploadArea) {
        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                uploadArea.classList.add('border-indigo-500', 'bg-slate-900');
            });
        });
        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                uploadArea.classList.remove('border-indigo-500', 'bg-slate-900');
            });
        });
        uploadArea.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            if (!dt || !dt.files || !dt.files.length) return;
            const file = dt.files[0];
            handleFile(file);
        });
    }

    // Atualiza tempos
    if (videoPreview) {
        videoPreview.addEventListener('loadedmetadata', () => {
            if (durationEl) durationEl.textContent = formatTime(videoPreview.duration || 0);
            if (currentTimeEl) currentTimeEl.textContent = formatTime(videoPreview.currentTime || 0);
        });
        videoPreview.addEventListener('timeupdate', () => {
            if (currentTimeEl) currentTimeEl.textContent = formatTime(videoPreview.currentTime || 0);
        });
    }

    // Extração de frames
    if (extractButton) {
        extractButton.addEventListener('click', async () => {
            if (!videoPreview || !currentFile) {
                setStatus('Carregue um vídeo antes de extrair os frames.', 'error');
                return;
            }

            const interval = parseFloat(intervalInput.value || '1');
            if (!Number.isFinite(interval) || interval <= 0) {
                setStatus('Defina um intervalo de tempo válido (em segundos).', 'error');
                return;
            }

            const duration = videoPreview.duration;
            if (!Number.isFinite(duration) || duration <= 0) {
                setStatus('Ainda não foi possível ler a duração do vídeo. Tente novamente em alguns segundos.', 'error');
                return;
            }

            const maxFrames = 200;
            const estimatedFrames = Math.min(Math.floor(duration / interval) + 1, maxFrames);
            frames = [];
            renderFrames();

            extractButton.disabled = true;
            clearButton && (clearButton.disabled = true);
            downloadSelectedButton && (downloadSelectedButton.disabled = true);

            setStatus(`Extraindo aproximadamente ${estimatedFrames} frames...`, 'info');

            const offscreenVideo = document.createElement('video');
            offscreenVideo.crossOrigin = 'anonymous';
            offscreenVideo.src = videoPreview.src;
            offscreenVideo.muted = true;

            await new Promise((resolve, reject) => {
                offscreenVideo.addEventListener('loadedmetadata', () => resolve(), { once: true });
                offscreenVideo.addEventListener('error', () => reject(new Error('Erro ao carregar vídeo para extração.')), { once: true });
            }).catch((err) => {
                console.error(err);
                setStatus('Não foi possível preparar o vídeo para extração de frames.', 'error');
                extractButton.disabled = false;
                clearButton && (clearButton.disabled = false);
                return;
            });

            const width = offscreenVideo.videoWidth;
            const height = offscreenVideo.videoHeight;
            if (!width || !height) {
                setStatus('Vídeo sem dimensões válidas para extração.', 'error');
                extractButton.disabled = false;
                clearButton && (clearButton.disabled = false);
                return;
            }

            let targetHeight = height;
            const res = resolutionSelect.value;
            if (res !== 'original') {
                const maxH = parseInt(res, 10);
                if (Number.isFinite(maxH) && height > maxH) {
                    const ratio = width / height;
                    targetHeight = maxH;
                    // eslint-disable-next-line no-var
                    var targetWidth = Math.round(maxH * ratio);
                } else {
                    targetHeight = height;
                    // eslint-disable-next-line no-var
                    var targetWidth = width;
                }
            } else {
                // eslint-disable-next-line no-var
                var targetWidth = width;
            }

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');

            const safeStep = Math.max(interval, duration / maxFrames);
            const times = [];
            for (let t = 0; t <= duration && times.length < maxFrames; t += safeStep) {
                times.push(Math.min(t, duration));
            }
            if (times[times.length - 1] !== duration && times.length < maxFrames) {
                times.push(duration);
            }

            frames = [];
            renderFrames();

            // Canvas auxiliar pequeno para comparar frames (modo inteligente)
            const analysisWidth = 64;
            const analysisHeight = Math.round((targetHeight / targetWidth) * analysisWidth) || 36;
            const analysisCanvas = document.createElement('canvas');
            analysisCanvas.width = analysisWidth;
            analysisCanvas.height = analysisHeight;
            const analysisCtx = analysisCanvas.getContext('2d');
            let lastImageData = null;

            const isSmartMode = !!(smartModeCheckbox && smartModeCheckbox.checked);
            const differenceThreshold = 0.05; // 5% de diferença média por pixel

            const isFrameDifferentEnough = () => {
                if (!analysisCtx) return true;
                const currentData = analysisCtx.getImageData(0, 0, analysisWidth, analysisHeight);
                if (!lastImageData) {
                    lastImageData = currentData;
                    return true;
                }
                const a = currentData.data;
                const b = lastImageData.data;
                const len = a.length;
                let diffSum = 0;
                for (let i = 0; i < len; i += 4) {
                    const dr = Math.abs(a[i] - b[i]);
                    const dg = Math.abs(a[i + 1] - b[i + 1]);
                    const db = Math.abs(a[i + 2] - b[i + 2]);
                    diffSum += dr + dg + db;
                }
                const maxDiff = (len / 4) * 3 * 255;
                const diffRatio = maxDiff ? diffSum / maxDiff : 0;
                if (diffRatio >= differenceThreshold) {
                    lastImageData = currentData;
                    return true;
                }
                return false;
            };

            let acceptedCount = 0;
            for (let i = 0; i < times.length; i++) {
                const t = times[i];
                // eslint-disable-next-line no-await-in-loop
                await new Promise((resolve) => {
                    const onSeeked = () => {
                        if (!ctx) {
                            resolve();
                            return;
                        }
                        ctx.drawImage(offscreenVideo, 0, 0, targetWidth, targetHeight);
                        if (analysisCtx) {
                            analysisCtx.drawImage(offscreenVideo, 0, 0, analysisWidth, analysisHeight);
                        }

                        // Se modo inteligente estiver ativo, só aceita se o frame for diferente o suficiente
                        if (!isSmartMode || isFrameDifferentEnough()) {
                            const dataUrl = canvas.toDataURL('image/png');
                            frames.push({
                                time: t,
                                dataUrl,
                                selected: true
                            });
                            acceptedCount++;
                            renderFrames();
                        }
                        resolve();
                    };
                    offscreenVideo.currentTime = t;
                    offscreenVideo.addEventListener('seeked', onSeeked, { once: true });
                });

                setStatus(`Extraindo frames... ${i + 1} / ${times.length}`, 'info');
            }

            setStatus(`Extração concluída: ${acceptedCount} frames disponíveis (de ${times.length} avaliados).`, 'success');
            extractButton.disabled = false;
            clearButton && (clearButton.disabled = false);
            updateFrameCounter();
        });
    }

    // Limpar tudo
    if (clearButton) {
        clearButton.addEventListener('click', () => {
            resetAll();
        });
    }

    // Download dos selecionados (único arquivo .zip)
    if (downloadSelectedButton) {
        downloadSelectedButton.addEventListener('click', async () => {
            const selected = frames.filter(f => f.selected);
            if (!selected.length) {
                setStatus('Selecione ao menos um frame para baixar.', 'error');
                return;
            }

            if (typeof window.JSZip === 'undefined') {
                setStatus('Biblioteca de ZIP não carregada. Verifique sua conexão ou recarregue a página.', 'error');
                return;
            }

            const JSZip = window.JSZip;
            const zip = new JSZip();
            const baseName = (currentFile?.name || 'video').split('.').slice(0, -1).join('.') || 'video';

            setStatus(`Compactando ${selected.length} frame(s) em um arquivo .zip...`, 'info');

            // Converte dataURL para blob binário e adiciona ao ZIP
            const addImageToZip = (zipFolder, name, dataUrl) => {
                const base64Data = dataUrl.split(',')[1];
                zipFolder.file(name, base64Data, { base64: true });
            };

            const framesFolder = zip.folder('frames');
            selected.forEach((frame, idx) => {
                const fileName = `${baseName}-frame-${String(idx + 1).padStart(3, '0')}.png`;
                addImageToZip(framesFolder || zip, fileName, frame.dataUrl);
            });

            try {
                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(zipBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${baseName}-frames.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setStatus(`Download iniciado: ${baseName}-frames.zip`, 'success');
            } catch (error) {
                console.error('Erro ao gerar ZIP de frames:', error);
                setStatus('Ocorreu um erro ao gerar o arquivo ZIP.', 'error');
            }
        });
    }

    // Estado inicial
    resetAll();
}


