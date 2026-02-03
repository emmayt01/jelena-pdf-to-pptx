// Set worker path for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';

document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const statusArea = document.getElementById('status-area');
    const downloadArea = document.getElementById('download-area');
    const progressBar = document.getElementById('progress-bar');
    const statusText = document.getElementById('status-text');
    const filenameDisplay = document.getElementById('filename-display');
    const convertBtn = document.getElementById('convert-btn');
    const downloadBtn = document.getElementById('download-btn');
    const resetBtn = document.getElementById('reset-btn');
    const canvas = document.getElementById('render-canvas');
    const ctx = canvas.getContext('2d');

    let currentFile = null;
    let generatedPptx = null;

    // --- Drag & Drop ---
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, e => {
            e.preventDefault();
            e.stopPropagation();
        });
    });

    ['dragenter', 'dragover'].forEach(evt => {
        dropZone.addEventListener(evt, () => dropZone.classList.add('dragover'));
    });

    ['dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, () => dropZone.classList.remove('dragover'));
    });

    dropZone.addEventListener('drop', e => {
        const files = e.dataTransfer.files;
        if (files.length) handleFile(files[0]);
    });

    browseBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', e => {
        if (e.target.files.length) handleFile(e.target.files[0]);
    });

    function handleFile(file) {
        if (!file.name.toLowerCase().endsWith('.pdf')) {
            alert('請選擇 PDF 檔案。');
            return;
        }
        currentFile = file;
        filenameDisplay.textContent = file.name;

        dropZone.style.display = 'none';
        statusArea.style.display = 'block';
        downloadArea.style.display = 'none';

        resetStatus();
    }

    function resetStatus() {
        progressBar.style.width = '0%';
        statusText.textContent = '準備就緒';
        convertBtn.disabled = false;
        convertBtn.textContent = '開始轉換';
    }

    // --- Conversion Logic ---
    convertBtn.addEventListener('click', async () => {
        if (!currentFile) return;

        try {
            convertBtn.disabled = true;
            convertBtn.textContent = '處理中...';
            statusText.textContent = '正在載入 PDF...';

            const fileReader = new FileReader();
            fileReader.onload = async function () {
                const typedarray = new Uint8Array(this.result);
                await startConversion(typedarray);
            };
            fileReader.readAsArrayBuffer(currentFile);

        } catch (error) {
            console.error(error);
            statusText.textContent = 'Error: ' + error.message;
            convertBtn.disabled = false;
        }
    });

    async function startConversion(data) {
        const pdf = await pdfjsLib.getDocument(data).promise;
        const totalPages = pdf.numPages;

        // Initialize PptxGenJS
        const pptx = new PptxGenJS();

        for (let i = 1; i <= totalPages; i++) {
            statusText.textContent = `Rendering page ${i} of ${totalPages}...`;

            const page = await pdf.getPage(i);

            // Set high resolution scale (2.0 or higher for clear slides)
            const viewport = page.getViewport({ scale: 2.0 });

            // Set canvas dimensions
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            // Render PDF page to canvas
            await page.render({
                canvasContext: ctx,
                viewport: viewport
            }).promise;

            // Convert canvas to Data URL (Image)
            const imgData = canvas.toDataURL('image/png');

            // Calculate slide size for this page (match aspect ratio)
            // PPT uses inches. pdf.js uses points. 72 pts = 1 inch.
            const wInches = viewport.width / (72 * 2.0); // divide by scale
            const hInches = viewport.height / (72 * 2.0);

            // Add Slide
            const slide = pptx.addSlide();

            // Try to set slide layout/size based on first page context or standard
            // Note: PptxGenJS has global layout. We use a sensible fit or custom.
            // For simplicity in MVP: cover the whole standard slide (10x5.625 for 16:9)
            // Or better: set layout for the whole deck based on first page.
            if (i === 1) {
                // Approximate Layout detection
                const ratio = wInches / hInches;
                if (ratio > 1.5) {
                    pptx.layout = 'LAYOUT_16x9';
                } else if (ratio > 1.2) {
                    pptx.layout = 'LAYOUT_4x3';
                } else {
                    // Vertical or Square: custom
                    pptx.defineLayout({ name: 'CUSTOM', width: wInches, height: hInches });
                    pptx.layout = 'CUSTOM';
                }
            }

            // Add image to cover full slide (using 100% units)
            slide.addImage({
                data: imgData,
                x: 0,
                y: 0,
                w: '100%',
                h: '100%'
            });

            // Update progress
            const progress = (i / totalPages) * 100;
            progressBar.style.width = progress + '%';
        }

        statusText.textContent = 'Packaging PPTX...';
        generatedPptx = pptx;

        // Show download UI
        setTimeout(() => {
            statusArea.style.display = 'none';
            downloadArea.style.display = 'block';
        }, 800);
    }

    downloadBtn.addEventListener('click', () => {
        console.log("Download button clicked");
        if (generatedPptx) {
            const outName = currentFile.name.replace('.pdf', '') + '_Converted.pptx';
            console.log("Saving file as:", outName);

            // Show feedback that download is starting
            downloadBtn.textContent = 'Saving...';
            downloadBtn.disabled = true;

            generatedPptx.writeFile({ fileName: outName })
                .then(fileName => {
                    console.log(`Created file: ${fileName}`);
                    downloadBtn.textContent = 'Download Again';
                    downloadBtn.disabled = false;
                })
                .catch(err => {
                    console.error("Download failed:", err);
                    alert("Download failed: " + err.message);
                    downloadBtn.textContent = 'Retry Download';
                    downloadBtn.disabled = false;
                });
        } else {
            console.error("No presentation object found");
            alert("Error: No presentation generated. Please try converting again.");
        }
    });

    resetBtn.addEventListener('click', () => {
        currentFile = null;
        generatedPptx = null;
        fileInput.value = '';
        downloadArea.style.display = 'none';
        dropZone.style.display = 'block';
    });
});
