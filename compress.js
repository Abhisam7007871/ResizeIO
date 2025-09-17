document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const uploadBox = document.getElementById('uploadBox');
  const fileInput = document.getElementById('compressFile');
  const urlInput = document.getElementById('urlInput');
  const urlSubmit = document.getElementById('urlSubmit');
  const imageWorkspace = document.getElementById('imageWorkspace');
  const workspaceContainer = document.getElementById('workspaceContainer');
  const removeBtn = document.getElementById('removeBtn');
  const replaceBtn = document.getElementById('replaceBtn');
  const compressControls = document.getElementById('compressControls');
  const qualityIn = document.getElementById('qualityIn');
  const qualityValue = document.getElementById('qualityValue');
  const doCompress = document.getElementById('doCompress');
  const resultPreview = document.getElementById('resultPreview');
  const resultContainer = document.getElementById('resultContainer');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const uploadSection = document.getElementById('uploadSection');
  const featureLinks = document.querySelectorAll('.feature-list a');
  const sizeDisplay = document.getElementById('sizeDisplay');

  // State management
  let images = [];
  let currentFeature = 'image-compressor';
  let isBulkMode = false;

  // Create popup for replace functionality
  const popup = document.createElement('div');
  popup.className = 'popup';
  popup.innerHTML = `
    <div class="popup-content">
      <h3>Upload New Image</h3>
      <div class="popup-options">
        <div class="popup-option-btn">
          <i class="fas fa-desktop"></i> Device
          <input type="file" class="file-input" id="popupFile" accept="image/*" ${isBulkMode ? 'multiple' : ''}>
        </div>
        <div class="popup-option-btn" id="popupGoogleDriveBtn">
          <i class="fab fa-google-drive"></i> Google Drive
        </div>
        <div class="popup-option-btn" id="popupDropboxBtn">
          <i class="fab fa-dropbox"></i> Dropbox
        </div>
        <div class="url-upload">
          <input type="text" class="url-input" placeholder="Paste image URL(s)" id="popupUrlInput">
          <button class="url-submit" id="popupUrlSubmit">Upload</button>
        </div>
      </div>
      <button class="close-btn" id="closePopup">Close</button>
    </div>
  `;
  document.body.appendChild(popup);

  // Initialize the page
  init();

  function init() {
    // Handle menu toggle for mobile
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });

    // Handle feature links
    featureLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const feature = link.getAttribute('href').substring(1);
        setActiveFeature(feature);
      });
    });

    // Set initial feature based on URL hash
    if (window.location.hash) {
      setActiveFeature(window.location.hash.substring(1));
    } else {
      setActiveFeature('image-compressor'); // Default to Image Compressor
    }

    // Handle file input (initial upload)
    fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
    });

    // Handle URL submit (initial upload)
    urlSubmit.addEventListener('click', () => {
      const urls = urlInput.value.trim().split(',').map(url => url.trim()).filter(url => url);
      if (urls.length > 0) {
        handleUrls(urls);
      } else {
        showError('Please enter valid URL(s) separated by commas.');
      }
    });

    // Handle remove button
    removeBtn.addEventListener('click', () => {
      resetUploadSection();
    });

    // Handle replace button and popup
    replaceBtn.addEventListener('click', () => {
      showPopup();
    });

    // Drag and drop
    setupDragAndDrop();

    // Live update on quality input
    qualityIn.addEventListener('input', () => {
      qualityValue.textContent = `${qualityIn.value}%`;
      updateWorkspace();
    });

    // Compress and download
    doCompress.addEventListener('click', () => {
      processCompress();
    });

    // Handle hash change for feature selection
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.substring(1);
      if (['image-compressor', 'compress-png', 'compress-jpg', 'compress-webp'].includes(hash)) {
        setActiveFeature(hash);
      } else {
        setActiveFeature('image-compressor'); // Fallback to Image Compressor
      }
    });
  }

  function setActiveFeature(feature) {
    // Update URL hash
    window.location.hash = feature;
    currentFeature = feature;

    // Update active state in sidebar
    featureLinks.forEach(link => {
      const href = link.getAttribute('href').substring(1);
      if (href === feature) {
        link.classList.add('feature-active');
      } else {
        link.classList.remove('feature-active');
      }
    });

    // Set bulk mode for image-compressor
    isBulkMode = feature === 'image-compressor';
    fileInput.multiple = isBulkMode;
    const popupFile = document.getElementById('popupFile');
    if (popupFile) popupFile.multiple = isBulkMode;

    // Update UI based on feature
    updateFeatureUI();

    // Filter images if any
    if (images.length > 0) {
      filterImagesByFeature();
    }
  }

  function updateFeatureUI() {
    // Update upload text to indicate bulk mode
    if (isBulkMode) {
      uploadBox.classList.add('bulk-mode');
    } else {
      uploadBox.classList.remove('bulk-mode');
    }

    // Add format notice for format-specific features
    removeFormatNotice();

    if (currentFeature === 'compress-png') {
      addFormatNotice('Only PNG images will be processed.');
      qualityIn.value = 80;
    } else if (currentFeature === 'compress-jpg') {
      addFormatNotice('Only JPG images will be processed.');
      qualityIn.value = 80;
    } else if (currentFeature === 'compress-webp') {
      addFormatNotice('Only WebP images will be processed.');
      qualityIn.value = 80;
    } else {
      qualityIn.value = 80; // Default for Image Compressor
    }

    qualityValue.textContent = `${qualityIn.value}%`;
    updateWorkspace();
  }

  function addFormatNotice(message) {
    const notice = document.createElement('div');
    notice.className = 'format-notice';
    notice.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    uploadBox.appendChild(notice);
  }

  function removeFormatNotice() {
    const notice = uploadBox.querySelector('.format-notice');
    if (notice) notice.remove();
  }

  function filterImagesByFeature() {
    let filteredImages = [];

    switch (currentFeature) {
      case 'compress-png':
        filteredImages = images.filter(img => img.file.type === 'image/png');
        break;
      case 'compress-jpg':
        filteredImages = images.filter(img =>
          img.file.type === 'image/jpeg' || img.file.name.toLowerCase().endsWith('.jpg')
        );
        break;
      case 'compress-webp':
        filteredImages = images.filter(img => img.file.type === 'image/webp');
        break;
      default:
        filteredImages = [...images]; // Image Compressor includes all
    }

    if (filteredImages.length === 0 && images.length > 0) {
      showError(`No ${getFormatFromFeature()} images found. Please upload appropriate images.`);
      resetUploadSection();
      return;
    }

    // Limit to one image in format-specific modes
    if (!isBulkMode && filteredImages.length > 1) {
      filteredImages = [filteredImages[0]];
    }

    images = filteredImages;
    updateWorkspace();
  }

  function getFormatFromFeature() {
    switch (currentFeature) {
      case 'compress-png': return 'PNG';
      case 'compress-jpg': return 'JPG';
      case 'compress-webp': return 'WebP';
      default: return 'image';
    }
  }

  function setupDragAndDrop() {
    uploadBox.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadBox.style.backgroundColor = '#eff6ff';
      uploadBox.style.borderColor = '#2563eb';
    });

    uploadBox.addEventListener('dragleave', (e) => {
      e.preventDefault();
      uploadBox.style.backgroundColor = '#f9fafb';
      uploadBox.style.borderColor = '#d1d5db';
    });

    uploadBox.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadBox.style.backgroundColor = '#f9fafb';
      uploadBox.style.borderColor = '#d1d5db';
      handleFiles(e.dataTransfer.files);
    });
  }

  function handleFiles(files) {
    showLoading(true);

    // Reset images if not in bulk mode or replacing
    if (!isBulkMode || images.length === 0) {
      images = [];
    }

    const validFiles = Array.from(files).filter(file =>
      file.size <= 10 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
    );

    if (validFiles.length === 0) {
      showLoading(false);
      showError('No valid files. Max 10MB, JPG, PNG, GIF, or WEBP only.');
      return;
    }

    // Limit to one file in format-specific modes
    const filesToProcess = isBulkMode ? validFiles : validFiles.slice(0, 1);

    filesToProcess.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          images.push({
            src: e.target.result,
            file,
            width: img.width,
            height: img.height,
            name: file.name,
            originalSize: file.size
          });

          if (images.length === filesToProcess.length) {
            showLoading(false);
            filterImagesByFeature();
            uploadSection.style.display = 'none';
            imageWorkspace.style.display = 'block';
            compressControls.style.display = 'block';
            updateWorkspace();
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleUrls(urls) {
    showLoading(true);

    // Reset images if not in bulk mode or replacing
    if (!isBulkMode || images.length === 0) {
      images = [];
    }

    // Limit to one URL in format-specific modes
    const urlsToProcess = isBulkMode ? urls : urls.slice(0, 1);

    urlsToProcess.forEach(url => {
      fetch(url, { mode: 'cors' })
        .then(response => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.blob();
        })
        .then(blob => {
          const file = new File([blob], `image_${Date.now()}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type });
          handleFiles([file]);
        })
        .catch(error => {
          console.error('Fetch error for URL:', url, error);
          showLoading(false);
          showError('Failed to fetch some images.');
        });
    });
  }

  function showPopup() {
    popup.style.display = 'flex';
    const popupFile = document.getElementById('popupFile');
    const popupUrlInput = document.getElementById('popupUrlInput');
    const popupUrlSubmit = document.getElementById('popupUrlSubmit');
    const closePopup = document.getElementById('closePopup');
    const popupGoogleDriveBtn = document.getElementById('popupGoogleDriveBtn');
    const popupDropboxBtn = document.getElementById('popupDropboxBtn');

    // Set multiple attribute based on current mode
    popupFile.multiple = isBulkMode;

    // Handle file upload in popup
    popupFile.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      popup.style.display = 'none';
    });

    // Handle URL submit in popup
    popupUrlSubmit.addEventListener('click', () => {
      const urls = popupUrlInput.value.trim().split(',').map(url => url.trim()).filter(url => url);
      if (urls.length > 0) {
        handleUrls(urls);
        popup.style.display = 'none';
      } else {
        showError('Please enter valid URL(s).');
      }
    });

    // Handle Google Drive and Dropbox (placeholder)
    popupGoogleDriveBtn.addEventListener('click', () => {
      showError('Google Drive upload is not implemented yet.');
    });

    popupDropboxBtn.addEventListener('click', () => {
      showError('Dropbox upload is not implemented yet.');
    });

    // Handle close button
    closePopup.addEventListener('click', () => {
      popup.style.display = 'none';
    });
  }

  function resetUploadSection() {
    imageWorkspace.style.display = 'none';
    uploadSection.style.display = 'block';
    compressControls.style.display = 'none';
    resultPreview.style.display = 'none';
    workspaceContainer.innerHTML = '';
    resultContainer.innerHTML = '';
    sizeDisplay.innerHTML = '';
    images = [];
    fileInput.value = '';
    urlInput.value = '';
    qualityIn.value = 80;
    qualityValue.textContent = '80%';
  }

  function updateWorkspace() {
    workspaceContainer.innerHTML = ''; // Clear existing content to avoid duplicates
    sizeDisplay.innerHTML = '';
    const quality = parseInt(qualityIn.value) || 80;

    if (images.length === 0) return;

    images.forEach((img, index) => {
      const canvas = document.createElement('canvas');
      canvas.className = 'workspace-img';
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');

      // High-quality rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const image = new Image();
      image.onload = () => {
        ctx.drawImage(image, 0, 0, img.width, img.height);

        // Calculate compressed size
        const format = getOutputFormat(img.file);
        const qualityValue = format === 'png' ? undefined : quality / 100;
        const dataURL = canvas.toDataURL(`image/${format}`, qualityValue);
        const base64Length = dataURL.split(',')[1]?.length || 0;
        const compressedSize = Math.round((base64Length * 3/4) / 1024); // Approximate size in KB

        const div = document.createElement('div');
        div.appendChild(canvas);

        // Add image info
        const info = document.createElement('p');
        info.textContent = `${img.name} (${img.width}×${img.height})`;
        info.style.fontSize = '0.8rem';
        info.style.margin = '5px 0';
        div.appendChild(info);

        workspaceContainer.appendChild(div);

        // Update size display
        sizeDisplay.innerHTML = `<p>${img.name}: Original: ${formatSize(img.originalSize)} → Compressed: ${formatSize(compressedSize * 1024)}</p>`;
      };
      image.src = img.src;
    });
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function processCompress() {
    const quality = parseInt(qualityIn.value) || 80;
    if (quality < 1 || quality > 100) {
      showError('Quality must be between 1 and 100.');
      return;
    }

    showLoading(true);

    // Use requestAnimationFrame to prevent blinking
    requestAnimationFrame(() => {
      resultPreview.style.opacity = '0'; // Fade out for smooth transition
      setTimeout(() => {
        resultPreview.style.display = 'block';
        resultContainer.innerHTML = '';

        if (isBulkMode && images.length > 1) {
          createBulkZip(quality);
        } else {
          images.forEach((img, index) => {
            compressAndDownloadImage(img, quality, index);
          });
        }

        resultPreview.style.opacity = '1'; // Fade in
        showLoading(false);
      }, 50); // Small delay for transition
    });
  }

  function compressAndDownloadImage(img, quality, index) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const image = new Image();

    canvas.width = img.width;
    canvas.height = img.height;

    // High-quality rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    image.onload = () => {
      ctx.drawImage(image, 0, 0, img.width, img.height);

      const format = getOutputFormat(img.file);
      const qualityValue = format === 'png' ? undefined : quality / 100;

      const dataURL = canvas.toDataURL(`image/${format}`, qualityValue);
      const base64Length = dataURL.split(',')[1]?.length || 0;
      const compressedSize = Math.round((base64Length * 3/4) / 1024); // Approximate size in KB

      const div = document.createElement('div');
      div.innerHTML = `
        <img src="${dataURL}" class="result-img" alt="Compressed">
        <p>${img.name} → ${formatSize(compressedSize * 1024)} (Original: ${formatSize(img.originalSize)})</p>
      `;
      resultContainer.appendChild(div);

      // Create download link
      const link = document.createElement('a');
      link.download = `compressed_${index + 1}_${img.width}x${img.height}.${format}`;
      link.href = dataURL;
      link.click();
    };

    image.src = img.src;
  }

  function createBulkZip(quality) {
    const zip = new JSZip();
    let processed = 0;

    images.forEach((img, index) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const image = new Image();

      canvas.width = img.width;
      canvas.height = img.height;

      // High-quality rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      image.onload = () => {
        ctx.drawImage(image, 0, 0, img.width, img.height);

        const format = getOutputFormat(img.file);
        const qualityValue = format === 'png' ? undefined : quality / 100;

        const dataURL = canvas.toDataURL(`image/${format}`, qualityValue);
        const base64Data = dataURL.split(',')[1];

        // Add to zip
        zip.file(`compressed_${index + 1}_${img.width}x${img.height}.${format}`, base64Data, { base64: true });

        // Create preview
        const div = document.createElement('div');
        const base64Length = dataURL.split(',')[1]?.length || 0;
        const compressedSize = Math.round((base64Length * 3/4) / 1024);
        div.innerHTML = `
          <img src="${dataURL}" class="result-img" alt="Compressed">
          <p>${img.name} → ${formatSize(compressedSize * 1024)} (Original: ${formatSize(img.originalSize)})</p>
        `;
        resultContainer.appendChild(div);

        processed++;

        if (processed === images.length) {
          zip.generateAsync({ type: 'blob' }).then(content => {
            saveAs(content, 'compressed_images.zip');
          });
        }
      };

      image.src = img.src;
    });
  }

  function getOutputFormat(file) {
    if (currentFeature === 'compress-png') return 'png';
    if (currentFeature === 'compress-jpg') return 'jpeg';
    if (currentFeature === 'compress-webp') return 'webp';
    if (file.type === 'image/jpeg') return 'jpeg';
    if (file.type === 'image/png') return 'png';
    if (file.type === 'image/webp') return 'webp';
    return 'jpeg'; // Default
  }

  function showError(message) {
    const existingError = document.querySelector('.error-message');
    if (existingError) existingError.remove();

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    uploadSection.parentNode.insertBefore(errorDiv, uploadSection.nextSibling);

    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  function showLoading(show) {
    const existingLoading = document.querySelector('.loading-overlay');
    if (existingLoading) existingLoading.remove();

    if (show) {
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'loading-overlay';
      loadingDiv.innerHTML = `
        <div class="loading-spinner"></div>
        <p>Processing images...</p>
      `;
      document.body.appendChild(loadingDiv);
    }
  }
});