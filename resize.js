document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const uploadBox = document.getElementById('uploadBox');
  const fileInput = document.getElementById('resizeFile');
  const urlInput = document.getElementById('urlInput');
  const urlSubmit = document.getElementById('urlSubmit');
  const imagePreview = document.getElementById('imagePreview');
  const previewContainer = document.getElementById('previewContainer');
  const removeBtn = document.getElementById('removeBtn');
  const replaceBtn = document.getElementById('replaceBtn');
  const resizeControls = document.getElementById('resizeControls');
  const widthIn = document.getElementById('widthIn');
  const heightIn = document.getElementById('heightIn');
  const maintainAspectBtn = document.getElementById('maintainAspectBtn');
  const doResize = document.getElementById('doResize');
  const resultPreview = document.getElementById('resultPreview');
  const resultContainer = document.getElementById('resultContainer');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const uploadSection = document.getElementById('uploadSection');
  const featureLinks = document.querySelectorAll('.feature-list a');
  
  // State management
  let images = [];
  let originalDimensions = [];
  let aspectRatios = [];
  let maintainAspect = true;
  let currentFeature = 'image-resizer';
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

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.top-nav') && navLinks.classList.contains('active')) {
        navLinks.classList.remove('active');
      }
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

    // Maintain/Free Aspect
    maintainAspectBtn.addEventListener('click', () => {
      toggleAspectRatio();
    });

    // Live update on width input
    widthIn.addEventListener('input', () => {
      updateDimensions('width');
    });

    // Live update on height input
    heightIn.addEventListener('input', () => {
      updateDimensions('height');
    });

    // Resize and download
    doResize.addEventListener('click', () => {
      processResize();
    });
  }

  function setActiveFeature(feature) {
    // Update URL hash
    window.location.hash = feature;
    currentFeature = feature;
    
    // Update active state in sidebar
    featureLinks.forEach(link => {
      if (link.getAttribute('href') === `#${feature}`) {
        link.classList.add('feature-active');
      } else {
        link.classList.remove('feature-active');
      }
    });
    
    // Set bulk mode for bulk features
    isBulkMode = feature === 'bulk-image-resizer';
    fileInput.multiple = isBulkMode;
    
    // Update UI based on feature
    updateFeatureUI();
    
    // If we already have images, filter them according to the feature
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
    
    if (currentFeature === 'resize-png') {
      addFormatNotice('Only PNG images will be processed.');
    } else if (currentFeature === 'resize-jpg') {
      addFormatNotice('Only JPG images will be processed.');
    } else if (currentFeature === 'resize-webp') {
      addFormatNotice('Only WebP images will be processed.');
    }
  }

  function addFormatNotice(message) {
    const notice = document.createElement('div');
    notice.className = 'format-notice';
    notice.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    uploadBox.appendChild(notice);
  }

  function removeFormatNotice() {
    const notice = uploadBox.querySelector('.format-notice');
    if (notice) {
      notice.remove();
    }
  }

  function filterImagesByFeature() {
    let filteredImages = [];
    
    switch(currentFeature) {
      case 'resize-png':
        filteredImages = images.filter(img => img.file.type === 'image/png');
        break;
      case 'resize-jpg':
        filteredImages = images.filter(img => 
          img.file.type === 'image/jpeg' || img.file.name.toLowerCase().endsWith('.jpg')
        );
        break;
      case 'resize-webp':
        filteredImages = images.filter(img => img.file.type === 'image/webp');
        break;
      default:
        filteredImages = [...images];
    }
    
    if (filteredImages.length === 0) {
      showError(`No ${getFormatFromFeature()} images found. Please upload appropriate images.`);
      resetUploadSection();
      return;
    }
    
    // If not in bulk mode, only keep the first image
    if (!isBulkMode && filteredImages.length > 1) {
      filteredImages = [filteredImages[0]];
    }
    
    images = filteredImages;
    updatePreview();
  }

  function getFormatFromFeature() {
    switch(currentFeature) {
      case 'resize-png': return 'PNG';
      case 'resize-jpg': return 'JPG';
      case 'resize-webp': return 'WebP';
      default: return '';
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
    
    // Reset images array if not in bulk mode or if we're replacing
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
    
    // Process each file
    let processedCount = 0;
    validFiles.forEach(file => {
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
          
          processedCount++;
          
          if (processedCount === validFiles.length) {
            showLoading(false);
            filterImagesByFeature();
            uploadSection.style.display = 'none';
            imagePreview.style.display = 'block';
            resizeControls.style.display = 'block';
            
            originalDimensions = images.map(img => ({ width: img.width, height: img.height }));
            aspectRatios = images.map(img => img.width / img.height);
            
            if (images.length > 0) {
              widthIn.value = originalDimensions[0].width;
              heightIn.value = originalDimensions[0].height;
            }
            
            updatePreview();
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleUrls(urls) {
    showLoading(true);
    
    // Reset images array if not in bulk mode or if we're replacing
    if (!isBulkMode || images.length === 0) {
      images = [];
    }
    
    let processedCount = 0;
    urls.forEach(url => {
      fetch(url, { mode: 'cors' })
        .then(response => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.blob();
        })
        .then(blob => {
          const file = new File([blob], `image_${Date.now()}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type });
          handleFiles([file]);
          processedCount++;
        })
        .catch(error => {
          console.error('Fetch error for URL:', url, error);
          processedCount++;
          if (processedCount === urls.length) {
            showLoading(false);
          }
        });
    });
  }

  function showPopup() {
    popup.style.display = 'flex';
    const popupFile = document.getElementById('popupFile');
    const popupUrlInput = document.getElementById('popupUrlInput');
    const popupUrlSubmit = document.getElementById('popupUrlSubmit');
    const closePopup = document.getElementById('closePopup');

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

    // Handle close button
    closePopup.addEventListener('click', () => {
      popup.style.display = 'none';
    });
  }

  function resetUploadSection() {
    imagePreview.style.display = 'none';
    uploadSection.style.display = 'block';
    resizeControls.style.display = 'none';
    resultPreview.style.display = 'none';
    previewContainer.innerHTML = '';
    resultContainer.innerHTML = '';
    images = [];
    fileInput.value = '';
    urlInput.value = '';
    widthIn.value = '';
    heightIn.value = '';
  }

  function toggleAspectRatio() {
    maintainAspect = !maintainAspect;
    maintainAspectBtn.textContent = maintainAspect ? 'Maintain Aspect' : 'Free Aspect';
    
    if (maintainAspect && images.length > 0) {
      const newWidth = parseInt(widthIn.value) || originalDimensions[0].width;
      heightIn.value = Math.round(newWidth / aspectRatios[0]);
      updatePreview();
    }
  }

  function updateDimensions(dimension) {
    if (maintainAspect && images.length > 0) {
      if (dimension === 'width' && widthIn.value) {
        const newWidth = parseInt(widthIn.value);
        heightIn.value = Math.round(newWidth / aspectRatios[0]);
      } else if (dimension === 'height' && heightIn.value) {
        const newHeight = parseInt(heightIn.value);
        widthIn.value = Math.round(newHeight * aspectRatios[0]);
      }
    }
    
    if ((widthIn.value && !isNaN(widthIn.value)) || (heightIn.value && !isNaN(heightIn.value))) {
      updatePreview();
    }
  }

  function updatePreview() {
    if (images.length > 0) {
      previewContainer.innerHTML = '';
      images.forEach((img, index) => {
        const canvas = document.createElement('canvas');
        canvas.className = 'preview-img';
        const newWidth = widthIn.value || img.width;
        const newHeight = heightIn.value || img.height;
        canvas.width = newWidth;
        canvas.height = newHeight;
        const ctx = canvas.getContext('2d');
        
        // Use high-quality image rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        const image = new Image();
        image.onload = () => {
          ctx.drawImage(image, 0, 0, newWidth, newHeight);
        };
        image.src = img.src;
        
        const div = document.createElement('div');
        div.appendChild(canvas);
        
        // Add image info for bulk mode
        if (isBulkMode) {
          const info = document.createElement('p');
          info.textContent = `${img.name} (${img.width}×${img.height})`;
          info.style.fontSize = '0.8rem';
          info.style.margin = '5px 0';
          div.appendChild(info);
        }
        
        previewContainer.appendChild(div);
      });
    }
  }

  function processResize() {
    if (!widthIn.value || !heightIn.value) {
      showError('Please enter both width and height.');
      return;
    }
    
    const newWidth = parseInt(widthIn.value);
    const newHeight = parseInt(heightIn.value);
    
    if (newWidth <= 0 || newHeight <= 0) {
      showError('Width and height must be positive numbers.');
      return;
    }
    
    showLoading(true);
    
    setTimeout(() => {
      resultPreview.style.display = 'block';
      resultContainer.innerHTML = '';
      
      if (isBulkMode && images.length > 1) {
        // Create zip for bulk download
        createBulkZip(newWidth, newHeight);
      } else {
        // Download individual images
        images.forEach((img, index) => {
          resizeAndDownloadImage(img, newWidth, newHeight, index);
        });
      }
      
      showLoading(false);
    }, 500);
  }

  function resizeAndDownloadImage(img, newWidth, newHeight, index) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const image = new Image();
    
    canvas.width = newWidth;
    canvas.height = newHeight;
    
    // Use high-quality image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    image.onload = () => {
      ctx.drawImage(image, 0, 0, newWidth, newHeight);
      
      const format = getOutputFormat(img.file);
      const quality = getQualitySetting(format);
      
      const dataURL = canvas.toDataURL(`image/${format}`, quality);
      
      const div = document.createElement('div');
      div.innerHTML = `
        <img src="${dataURL}" class="result-img" alt="Resized">
        <p>${img.name} → ${newWidth}×${newHeight}</p>
      `;
      resultContainer.appendChild(div);
      
      // Create download link
      const link = document.createElement('a');
      link.download = `resized_${index + 1}_${newWidth}x${newHeight}.${format}`;
      link.href = dataURL;
      link.click();
    };
    
    image.src = img.src;
  }

  function createBulkZip(newWidth, newHeight) {
    const zip = new JSZip();
    let processed = 0;
    
    images.forEach((img, index) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const image = new Image();
      
      canvas.width = newWidth;
      canvas.height = newHeight;
      
      // Use high-quality image rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      image.onload = () => {
        ctx.drawImage(image, 0, 0, newWidth, newHeight);
        
        const format = getOutputFormat(img.file);
        const quality = getQualitySetting(format);
        
        const dataURL = canvas.toDataURL(`image/${format}`, quality);
        const base64Data = dataURL.split(',')[1];
        
        // Add to zip
        zip.file(`resized_${index + 1}_${newWidth}x${newHeight}.${format}`, base64Data, {base64: true});
        
        // Create preview
        const div = document.createElement('div');
        div.innerHTML = `
          <img src="${dataURL}" class="result-img" alt="Resized">
          <p>${img.name} → ${newWidth}×${newHeight}</p>
        `;
        resultContainer.appendChild(div);
        
        processed++;
        
        // When all images are processed, generate and download the zip
        if (processed === images.length) {
          zip.generateAsync({type: 'blob'}).then(content => {
            saveAs(content, 'resized_images.zip');
          });
        }
      };
      
      image.src = img.src;
    });
  }

  function getOutputFormat(file) {
    // For format-specific features, use that format
    if (currentFeature === 'resize-png') return 'png';
    if (currentFeature === 'resize-jpg') return 'jpeg';
    if (currentFeature === 'resize-webp') return 'webp';
    
    // Otherwise, keep the original format
    if (file.type === 'image/jpeg') return 'jpeg';
    if (file.type === 'image/png') return 'png';
    if (file.type === 'image/webp') return 'webp';
    
    // Default to jpeg
    return 'jpeg';
  }

  function getQualitySetting(format) {
    // Set appropriate quality based on format
    if (format === 'png') return undefined; // PNG doesn't use quality parameter
    return 0.92; // High quality for JPEG and WebP
  }

  function showError(message) {
    // Remove any existing error messages
    const existingError = document.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }
    
    // Create and show error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    
    uploadSection.parentNode.insertBefore(errorDiv, uploadSection.nextSibling);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  function showLoading(show) {
    // Remove any existing loading overlay
    const existingLoading = document.querySelector('.loading-overlay');
    if (existingLoading) {
      existingLoading.remove();
    }
    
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