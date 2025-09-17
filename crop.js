document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const uploadBox = document.getElementById('uploadBox');
  const fileInput = document.getElementById('cropFile');
  const urlInput = document.getElementById('urlInput');
  const urlSubmit = document.getElementById('urlSubmit');
  const imagePreview = document.getElementById('imagePreview');
  const previewContainer = document.getElementById('previewContainer');
  const removeBtn = document.getElementById('removeBtn');
  const cropControls = document.getElementById('cropControls');
  const doCrop = document.getElementById('doCrop');
  const cropButtons = document.querySelectorAll('.crop-btn');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const uploadSection = document.getElementById('uploadSection');
  const featureLinks = document.querySelectorAll('.feature-list a');
  const footerLinks = document.querySelectorAll('.footer-links a');

  // State management
  let images = [];
  let cropSelection = { x: 0, y: 0, width: 0, height: 0 };
  let isDragging = false;
  let isResizing = false;
  let startX, startY, currentHandle = null;
  let currentRatio = 'free';
  let currentFeature = null; // No default feature
  let canvas, ctx, selector;
  let zoomLevel = 1; // For zoom in/out in free mode
  let maxImageWidth, maxImageHeight; // Image boundaries

  // Initialize the page
  init();

  function init() {
    // Handle menu toggle for mobile
   if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
        // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.top-nav') && navLinks.classList.contains('active')) {
        navLinks.classList.remove('active');
      }
    });
  }

    // Handle feature links (sidebar)
    featureLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const feature = link.getAttribute('href').substring(1);
        setActiveFeature(feature);
      });
    });

// Handle footer links
  const footerLinks = document.querySelectorAll('.footer-links a');
  footerLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      // Check if link points to current page or different page
      const href = link.getAttribute('href');
      const feature = link.getAttribute('data-feature');
      
      if (href.includes(window.location.pathname)) {
        // Same page, just set the feature
        e.preventDefault();
        // For index page, we might want to scroll to a specific section
        if (feature && document.getElementById(feature)) {
          document.getElementById(feature).scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        // Different page, store the feature in sessionStorage
        sessionStorage.setItem('redirectFeature', feature);
      }
    });
  });

    // Check for redirect feature from other pages or URL hash
    const redirectFeature = sessionStorage.getItem('redirectFeature') || (window.location.hash && window.location.hash.substring(1));
    if (redirectFeature) {
      sessionStorage.removeItem('redirectFeature');
      setActiveFeature(redirectFeature);
    }

    // Do not set any feature by default
    updateFeatureUI();

    // Handle file input
    fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
    });

    // Handle URL submit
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

    // Drag and drop
    setupDragAndDrop();

    // Handle crop button clicks
    cropButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        currentRatio = btn.getAttribute('data-ratio');
        cropButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updateCropSelection();
      });
    });

    // Crop and download
    doCrop.addEventListener('click', () => {
      processCrop();
    });

    // Zoom controls for free mode
    document.addEventListener('wheel', (e) => {
      if (currentRatio === 'free' && images.length > 0 && canvas) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1; // Zoom out or in
        const newZoomLevel = Math.max(0.5, Math.min(zoomLevel + delta, 3)); // Limit zoom: 0.5x to 3x

        // Check if selector would exceed image boundaries
        const newCanvasWidth = maxImageWidth * newZoomLevel;
        const newCanvasHeight = maxImageHeight * newZoomLevel;
        if (cropSelection.width > newCanvasWidth || cropSelection.height > newCanvasHeight) {
          return; // Stop zooming if selector would exceed boundaries
        }

        zoomLevel = newZoomLevel;
        updateCanvasWithZoom();
      }
    });
  }

  function setActiveFeature(feature) {
    currentFeature = feature || null;
    window.location.hash = feature || '';
    featureLinks.forEach(link => {
      link.classList.toggle('feature-active', link.getAttribute('href') === `#${feature}`);
    });
    updateFeatureUI();
    if (images.length > 0 && feature) {
      filterImagesByFeature();
    }
  }

  function updateFeatureUI() {
    removeFormatNotice();
    if (currentFeature === 'crop-png') {
      addFormatNotice('Only PNG images will be processed.');
    } else if (currentFeature === 'crop-jpg') {
      addFormatNotice('Only JPG images will be processed.');
    } else if (currentFeature === 'crop-webp') {
      addFormatNotice('Only WebP images will be processed.');
    }
  }

  function addFormatNotice(message) {
    const notice = document.createElement('div');
    notice.className = 'format-notice';
    notice.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    uploadBox.appendChild(notice);
    notice.style.display = 'block';
  }

  function removeFormatNotice() {
    const notice = uploadBox.querySelector('.format-notice');
    if (notice) notice.remove();
  }

  function filterImagesByFeature() {
    if (!currentFeature) return; // Skip filtering if no feature is selected
    let filteredImages = [];
    switch (currentFeature) {
      case 'crop-png':
        filteredImages = images.filter(img => img.file.type === 'image/png');
        break;
      case 'crop-jpg':
        filteredImages = images.filter(img => img.file.type === 'image/jpeg' || img.file.name.toLowerCase().endsWith('.jpg'));
        break;
      case 'crop-webp':
        filteredImages = images.filter(img => img.file.type === 'image/webp');
        break;
      case 'image-cropper':
        filteredImages = [...images];
        break;
      default:
        filteredImages = [...images];
    }
    if (filteredImages.length === 0) {
      showError(`No ${getFormatFromFeature()} images found. Please upload appropriate images.`);
      resetUploadSection();
      return;
    }
    images = filteredImages;
    setupCropCanvas();
  }

  function getFormatFromFeature() {
    switch (currentFeature) {
      case 'crop-png': return 'PNG';
      case 'crop-jpg': return 'JPG';
      case 'crop-webp': return 'WebP';
      case 'image-cropper': return 'image';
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
    images = [];
    previewContainer.innerHTML = '';
    const validFiles = Array.from(files).filter(file =>
      file.size <= 10 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
    );
    if (validFiles.length === 0) {
      showLoading(false);
      showError('No valid files. Max 10MB, JPG, PNG, GIF, or WEBP only.');
      return;
    }
    const firstValidFile = validFiles.slice(0, 1);
    firstValidFile.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          images.push({
            src: e.target.result,
            file,
            width: img.width,
            height: img.height,
            name: file.name
          });
          maxImageWidth = img.width;
          maxImageHeight = img.height;
          filterImagesByFeature();
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
          cropControls.style.display = 'block';
          showLoading(false);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleUrls(urls) {
    showLoading(true);
    images = [];
    previewContainer.innerHTML = '';
    const firstUrl = urls.slice(0, 1);
    Promise.all(firstUrl.map(url => {
      try {
        new URL(url);
      } catch {
        throw new Error('Invalid URL format');
      }
      return fetch(url, { mode: 'cors' })
        .then(response => {
          if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
          const contentType = response.headers.get('content-type');
          if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(contentType)) {
            throw new Error('URL does not point to a valid image');
          }
          return response.blob();
        })
        .then(blob => {
          if (blob.size > 10 * 1024 * 1024) {
            throw new Error('Image exceeds 10MB limit');
          }
          const fileName = url.split('/').pop() || `image_${Date.now()}.${blob.type.split('/')[1] || 'png'}`;
          return new File([blob], fileName, { type: blob.type });
        })
        .catch(error => {
          console.error('Fetch error for URL:', url, error);
          return null;
        });
    })).then(files => {
      const validFiles = files.filter(file => file !== null);
      showLoading(false);
      if (validFiles.length === 0) {
        showError('No valid images fetched from the provided URL(s). Ensure the URL points to a publicly accessible image (JPG, PNG, GIF, or WebP).');
        return;
      }
      handleFiles(validFiles);
    }).catch(error => {
      showLoading(false);
      showError(`Error fetching image: ${error.message}`);
    });
  }

  function setupCropCanvas() {
    if (images.length === 0) return;
    previewContainer.innerHTML = '';
    canvas = document.createElement('canvas');
    canvas.className = 'crop-canvas';
    const img = new Image();
    img.onload = () => {
      const maxWidth = 600;
      const scale = Math.min(maxWidth / img.width, 1) * zoomLevel;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Initialize crop selection to fit within image boundaries
      const initWidth = Math.min(canvas.width, canvas.height * (currentRatio !== 'free' ? getAspectRatio() : 1)) * 0.5;
      const initHeight = currentRatio !== 'free' ? initWidth / getAspectRatio() : initWidth;
      cropSelection = {
        x: (canvas.width - initWidth) / 2,
        y: (canvas.height - initHeight) / 2,
        width: initWidth,
        height: initHeight
      };

      updateCropSelection();
      createCropSelector();
      addCropInteraction();
    };
    img.src = images[0].src;
    previewContainer.appendChild(canvas);
  }

  function getAspectRatio() {
    if (currentRatio === 'free') return 1;
    const [ratioW, ratioH] = currentRatio.split(':').map(Number);
    return ratioW / ratioH;
  }

  function updateCanvasWithZoom() {
    if (!canvas || images.length === 0) return;
    const img = new Image();
    img.onload = () => {
      canvas.width = maxImageWidth * zoomLevel;
      canvas.height = maxImageHeight * zoomLevel;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Adjust crop selection proportionally
      const scale = zoomLevel / (canvas.width / maxImageWidth);
      cropSelection.x *= scale;
      cropSelection.y *= scale;
      cropSelection.width *= scale;
      cropSelection.height *= scale;
      updateCropSelection();
      updateSelector();
    };
    img.src = images[0].src;
  }

  function updateCropSelection() {
    if (!canvas) return;
    const maxWidth = canvas.width;
    const maxHeight = canvas.height;

    if (currentRatio !== 'free') {
      const aspectRatio = getAspectRatio();
      let targetWidth = cropSelection.width;
      let targetHeight = cropSelection.height;

      // Fit selector within canvas while maintaining aspect ratio
      if (targetWidth / targetHeight > aspectRatio) {
        targetWidth = targetHeight * aspectRatio;
      } else {
        targetHeight = targetWidth / aspectRatio;
      }
      // Ensure selector fits within image boundaries
      targetWidth = Math.min(targetWidth, maxWidth);
      targetHeight = Math.min(targetHeight, maxHeight);
      targetWidth = Math.min(targetWidth, maxWidth); // Recalculate to maintain exact ratio
      targetHeight = targetWidth / aspectRatio;

      cropSelection.width = targetWidth;
      cropSelection.height = targetHeight;
      cropSelection.x = Math.max(0, Math.min(cropSelection.x, maxWidth - cropSelection.width));
      cropSelection.y = Math.max(0, Math.min(cropSelection.y, maxHeight - cropSelection.height));
    } else {
      // Free mode: constrain within image boundaries
      cropSelection.width = Math.min(cropSelection.width, maxWidth);
      cropSelection.height = Math.min(cropSelection.height, maxHeight);
      cropSelection.x = Math.max(0, Math.min(cropSelection.x, maxWidth - cropSelection.width));
      cropSelection.y = Math.max(0, Math.min(cropSelection.y, maxHeight - cropSelection.height));
    }
    updateSelector();
  }

  function createCropSelector() {
    const existingSelector = document.querySelector('.crop-selector');
    if (existingSelector) existingSelector.remove();
    selector = document.createElement('div');
    selector.className = 'crop-selector';
    updateSelector();
    ['top-left', 'top-right', 'bottom-left', 'bottom-right'].forEach(pos => {
      const handle = document.createElement('div');
      handle.className = `crop-handle ${pos}`;
      selector.appendChild(handle);
    });
    previewContainer.appendChild(selector);
  }

  function updateSelector() {
    if (!selector || !canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const containerRect = previewContainer.getBoundingClientRect();
    selector.style.left = `${cropSelection.x + canvasRect.left - containerRect.left}px`;
    selector.style.top = `${cropSelection.y + canvasRect.top - containerRect.top}px`;
    selector.style.width = `${cropSelection.width}px`;
    selector.style.height = `${cropSelection.height}px`;
  }

  function addCropInteraction() {
    const handles = document.querySelectorAll('.crop-handle');

    selector.addEventListener('mousedown', (e) => {
      if (e.target === selector) {
        isDragging = true;
        const canvasRect = canvas.getBoundingClientRect();
        startX = e.clientX - canvasRect.left - cropSelection.x;
        startY = e.clientY - canvasRect.top - cropSelection.y;
        selector.style.cursor = 'move';
      }
    });

    handles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        isResizing = true;
        currentHandle = handle.className.split(' ')[1];
        const canvasRect = canvas.getBoundingClientRect();
        startX = e.clientX - canvasRect.left;
        startY = e.clientY - canvasRect.top;
        selector.style.cursor = getCursorStyle(currentHandle);
        document.addEventListener('mousemove', resize);
        document.addEventListener('mouseup', stopResize);
      });
    });

    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', stopDrag);
  }

  function getCursorStyle(handle) {
    switch (handle) {
      case 'top-left': return 'nwse-resize';
      case 'top-right': return 'nesw-resize';
      case 'bottom-left': return 'nesw-resize';
      case 'bottom-right': return 'nwse-resize';
      default: return 'move';
    }
  }

  function drag(e) {
    if (!isDragging) return;
    const canvasRect = canvas.getBoundingClientRect();
    const newX = e.clientX - canvasRect.left - startX;
    const newY = e.clientY - canvasRect.top - startY;

    // Constrain within image boundaries
    cropSelection.x = Math.max(0, Math.min(newX, canvas.width - cropSelection.width));
    cropSelection.y = Math.max(0, Math.min(newY, canvas.height - cropSelection.height));
    updateSelector();
  }

  function stopDrag() {
    isDragging = false;
    if (selector) selector.style.cursor = 'move';
  }

  function resize(e) {
    if (!isResizing) return;
    const canvasRect = canvas.getBoundingClientRect();
    const dx = e.clientX - canvasRect.left - startX;
    const dy = e.clientY - canvasRect.top - startY;
    let newWidth = cropSelection.width;
    let newHeight = cropSelection.height;
    let newX = cropSelection.x;
    let newY = cropSelection.y;

    if (currentRatio !== 'free') {
      const aspectRatio = getAspectRatio();
      if (currentHandle === 'bottom-right') {
        newWidth = cropSelection.width + dx;
        newHeight = newWidth / aspectRatio;
        // Constrain within image boundaries
        newWidth = Math.min(newWidth, canvas.width - cropSelection.x);
        newHeight = Math.min(newHeight, canvas.height - cropSelection.y);
        newWidth = newHeight * aspectRatio; // Maintain exact ratio
      } else if (currentHandle === 'top-left') {
        newWidth = cropSelection.width - dx;
        newHeight = newWidth / aspectRatio;
        newX = cropSelection.x + dx;
        newY = cropSelection.y + (cropSelection.height - newHeight);
        // Constrain within image boundaries
        newWidth = Math.min(newWidth, cropSelection.x + cropSelection.width);
        newHeight = Math.min(newHeight, cropSelection.y + cropSelection.height);
        newX = Math.max(0, newX);
        newY = Math.max(0, newY);
        newWidth = newHeight * aspectRatio; // Maintain exact ratio
      } else if (currentHandle === 'top-right') {
        newWidth = cropSelection.width + dx;
        newHeight = newWidth / aspectRatio;
        newY = cropSelection.y + (cropSelection.height - newHeight);
        // Constrain within image boundaries
        newWidth = Math.min(newWidth, canvas.width - cropSelection.x);
        newHeight = Math.min(newHeight, canvas.height - cropSelection.y);
        newY = Math.max(0, newY);
        newWidth = newHeight * aspectRatio; // Maintain exact ratio
      } else if (currentHandle === 'bottom-left') {
        newWidth = cropSelection.width - dx;
        newHeight = newWidth / aspectRatio;
        newX = cropSelection.x + dx;
        // Constrain within image boundaries
        newWidth = Math.min(newWidth, cropSelection.x + cropSelection.width);
        newHeight = Math.min(newHeight, canvas.height - cropSelection.y);
        newX = Math.max(0, newX);
        newWidth = newHeight * aspectRatio; // Maintain exact ratio
      }
    } else {
      if (currentHandle === 'bottom-right') {
        newWidth = cropSelection.width + dx;
        newHeight = cropSelection.height + dy;
      } else if (currentHandle === 'top-left') {
        newWidth = cropSelection.width - dx;
        newHeight = cropSelection.height - dy;
        newX = cropSelection.x + dx;
        newY = cropSelection.y + dy;
      } else if (currentHandle === 'top-right') {
        newWidth = cropSelection.width + dx;
        newHeight = cropSelection.height - dy;
        newY = cropSelection.y + dy;
      } else if (currentHandle === 'bottom-left') {
        newWidth = cropSelection.width - dx;
        newHeight = cropSelection.height + dy;
        newX = cropSelection.x + dx;
      }
    }

    // Constrain within image boundaries
    newWidth = Math.max(10, Math.min(newWidth, canvas.width));
    newHeight = Math.max(10, Math.min(newHeight, canvas.height));
    newX = Math.max(0, Math.min(newX, canvas.width - newWidth));
    newY = Math.max(0, Math.min(newY, canvas.height - newHeight));

    cropSelection.width = newWidth;
    cropSelection.height = newHeight;
    cropSelection.x = newX;
    cropSelection.y = newY;

    updateSelector();
    startX = e.clientX - canvasRect.left;
    startY = e.clientY - canvasRect.top;
  }

  function stopResize() {
    isResizing = false;
    currentHandle = null;
    if (selector) selector.style.cursor = 'move';
    document.removeEventListener('mousemove', resize);
    document.removeEventListener('mouseup', stopResize);
  }

  function processCrop() {
    if (cropSelection.width <= 0 || cropSelection.height <= 0) {
      showError('Please adjust the crop area.');
      return;
    }
    showLoading(true);
    images.forEach((img, index) => {
      const resultCanvas = document.createElement('canvas');
      const resultCtx = resultCanvas.getContext('2d');
      const image = new Image();
      image.onload = () => {
        const scaleX = image.width / (canvas.width / zoomLevel);
        const scaleY = image.height / (canvas.height / zoomLevel);
        const actualX = cropSelection.x * scaleX;
        const actualY = cropSelection.y * scaleY;
        const actualWidth = cropSelection.width * scaleX;
        const actualHeight = cropSelection.height * scaleY;
        resultCanvas.width = actualWidth;
        resultCanvas.height = actualHeight;
        resultCtx.drawImage(
          image,
          actualX, actualY, actualWidth, actualHeight,
          0, 0, actualWidth, actualHeight
        );
        let format = 'png';
        if (img.file.type === 'image/jpeg') format = 'jpeg';
        else if (img.file.type === 'image/webp') format = 'webp';
        const link = document.createElement('a');
        link.download = `cropped_${index + 1}_${Math.round(actualWidth)}x${Math.round(actualHeight)}.${format}`;
        link.href = resultCanvas.toDataURL(`image/${format}`);
        link.click();
        showLoading(false);
      };
      image.src = img.src;
    });
  }

  function resetUploadSection() {
    imagePreview.style.display = 'none';
    uploadSection.style.display = 'block';
    cropControls.style.display = 'none';
    previewContainer.innerHTML = '';
    images = [];
    fileInput.value = '';
    urlInput.value = '';
    cropSelection = { x: 0, y: 0, width: 0, height: 0 };
    zoomLevel = 1;
    if (selector) {
      selector.remove();
      selector = null;
    }
  }

  function showError(message) {
    const existingError = document.querySelector('.error-message');
    if (existingError) existingError.remove();
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    errorDiv.style.cssText = `
      background: #fef2f2;
      color: #b91c1c;
      padding: 1rem;
      border-radius: 8px;
      margin: 1rem 0;
      border: 1px solid #fecaca;
    `;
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
        <p>Processing image...</p>
      `;
      document.body.appendChild(loadingDiv);
    }
  }
});