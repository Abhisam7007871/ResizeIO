document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const uploadBox = document.getElementById('uploadBox');
  const fileInput = document.getElementById('convertFile');
  const urlInput = document.getElementById('urlInput');
  const urlSubmit = document.getElementById('urlSubmit');
  const imagePreview = document.getElementById('imagePreview');
  const previewContainer = document.getElementById('previewContainer');
  const removeBtn = document.getElementById('removeBtn');
  const replaceBtn = document.getElementById('replaceBtn');
  const convertControls = document.getElementById('convertControls');
  const formatIn = document.getElementById('formatIn');
  const doConvert = document.getElementById('doConvert');
  const resultPreview = document.getElementById('resultPreview');
  const resultContainer = document.getElementById('resultContainer');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const uploadSection = document.getElementById('uploadSection');
  const featureLinks = document.querySelectorAll('.feature-list a');
  const formatNotice = document.getElementById('formatNotice');

  // State management
  let images = [];
  let currentFeature = 'image-converter';

  // Create popup for replace functionality
  const popup = document.createElement('div');
  popup.className = 'popup';
  popup.innerHTML = `
    <div class="popup-content">
      <h3>Upload New Image</h3>
      <div class="popup-options">
        <div class="popup-option-btn">
          <i class="fas fa-desktop"></i> Device
          <input type="file" class="file-input" id="popupFile" accept="image/*" multiple>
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
      setActiveFeature('image-converter'); // Default to Image Converter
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

    // Convert and download
    doConvert.addEventListener('click', () => {
      processConvert();
    });

    // Handle hash change for feature selection
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.substring(1);
      if (['image-converter', 'svg-converter', 'png-converter', 'jpg-converter', 'gif-converter', 'webp-converter', 'bmp-converter'].includes(hash)) {
        setActiveFeature(hash);
      } else {
        setActiveFeature('image-converter'); // Fallback to Image Converter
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

    // Update format notice and file input accept attribute
    updateFeatureUI();

    // Filter images if any
    if (images.length > 0) {
      filterImagesByFeature();
    }
  }

  function updateFeatureUI() {
    const formatNoticeText = document.createElement('span');
    let acceptValue = 'image/*';

    switch (currentFeature) {
      case 'svg-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only SVG images are allowed.';
        acceptValue = 'image/svg+xml';
        break;
      case 'png-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only PNG images are allowed.';
        acceptValue = 'image/png';
        break;
      case 'jpg-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only JPG images are allowed.';
        acceptValue = 'image/jpeg';
        break;
      case 'gif-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only GIF images are allowed.';
        acceptValue = 'image/gif';
        break;
      case 'webp-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only WEBP images are allowed.';
        acceptValue = 'image/webp';
        break;
      case 'bmp-converter':
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Only BMP images are allowed.';
        acceptValue = 'image/bmp';
        break;
      default:
        formatNoticeText.innerHTML = '<i class="fas fa-info-circle"></i> Any image format is allowed.';
        acceptValue = 'image/*';
    }

    formatNotice.innerHTML = '';
    formatNotice.appendChild(formatNoticeText);
    fileInput.setAttribute('accept', acceptValue);
  }

  function filterImagesByFeature() {
    let filteredImages = [];

    switch (currentFeature) {
      case 'svg-converter':
        filteredImages = images.filter(img => img.file.type === 'image/svg+xml');
        break;
      case 'png-converter':
        filteredImages = images.filter(img => img.file.type === 'image/png');
        break;
      case 'jpg-converter':
        filteredImages = images.filter(img => img.file.type === 'image/jpeg');
        break;
      case 'gif-converter':
        filteredImages = images.filter(img => img.file.type === 'image/gif');
        break;
      case 'webp-converter':
        filteredImages = images.filter(img => img.file.type === 'image/webp');
        break;
      case 'bmp-converter':
        filteredImages = images.filter(img => img.file.type === 'image/bmp');
        break;
      default:
        filteredImages = [...images]; // Image Converter includes all
    }

    if (filteredImages.length === 0 && images.length > 0) {
      showError(`No ${getFormatFromFeature()} images found. Please upload the appropriate image type.`);
      resetUploadSection();
      return;
    }

    images = filteredImages;
    updatePreview();
  }

  function getFormatFromFeature() {
    switch (currentFeature) {
      case 'svg-converter': return 'SVG';
      case 'png-converter': return 'PNG';
      case 'jpg-converter': return 'JPG';
      case 'gif-converter': return 'GIF';
      case 'webp-converter': return 'WEBP';
      case 'bmp-converter': return 'BMP';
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
    // Reset images if replacing
    if (images.length === 0) {
      images = [];
    }

    const validFiles = Array.from(files).filter(file =>
      file.size <= 10 * 1024 * 1024 &&
      (currentFeature === 'image-converter' || file.type === getAcceptType())
    );

    if (validFiles.length === 0) {
      showError('No valid files. Max 10MB, and must match the selected format.');
      return;
    }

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

          if (images.length === validFiles.length) {
            uploadSection.style.display = 'none';
            imagePreview.style.display = 'block';
            convertControls.style.display = 'block';
            updatePreview();
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleUrls(urls) {
    // Reset images if replacing
    if (images.length === 0) {
      images = [];
    }

    urls.forEach(url => {
      fetch(url, { mode: 'cors' })
        .then(response => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.blob();
        })
        .then(blob => {
          const file = new File([blob], `image_${Date.now()}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type });
          if (currentFeature === 'image-converter' || blob.type === getAcceptType()) {
            handleFiles([file]);
          } else {
            showError(`Image format from URL does not match ${getFormatFromFeature()}.`);
          }
        })
        .catch(error => {
          console.error('Fetch error for URL:', url, error);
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

    popupFile.setAttribute('accept', getAcceptType());
    popupFile.multiple = currentFeature === 'image-converter';

    popupFile.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      popup.style.display = 'none';
    });

    popupUrlSubmit.addEventListener('click', () => {
      const urls = popupUrlInput.value.trim().split(',').map(url => url.trim()).filter(url => url);
      if (urls.length > 0) {
        handleUrls(urls);
        popup.style.display = 'none';
      } else {
        showError('Please enter valid URL(s).');
      }
    });

    popupGoogleDriveBtn.addEventListener('click', () => {
      showError('Google Drive upload is not implemented yet.');
    });

    popupDropboxBtn.addEventListener('click', () => {
      showError('Dropbox upload is not implemented yet.');
    });

    closePopup.addEventListener('click', () => {
      popup.style.display = 'none';
    });
  }

  function resetUploadSection() {
    imagePreview.style.display = 'none';
    uploadSection.style.display = 'block';
    convertControls.style.display = 'none';
    resultPreview.style.display = 'none';
    previewContainer.innerHTML = '';
    resultContainer.innerHTML = '';
    images = [];
    fileInput.value = '';
    urlInput.value = '';
  }

  function updatePreview() {
    previewContainer.innerHTML = '';
    images.forEach((img, index) => {
      const canvas = document.createElement('canvas');
      canvas.className = 'preview-img';
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      const image = new Image();
      image.onload = () => {
        ctx.drawImage(image, 0, 0);
        const div = document.createElement('div');
        div.appendChild(canvas);
        previewContainer.appendChild(div);
      };
      image.src = img.src;
    });
  }

  function processConvert() {
    const format = formatIn.value;
    if (!format) {
      showError('Please select a format.');
      return;
    }

    resultPreview.style.display = 'block';
    resultContainer.innerHTML = '';

    if (images.length > 1) {
      createBulkZip(format);
    } else {
      images.forEach((img, index) => {
        convertAndDownloadImage(img, format, index);
      });
    }
  }

  function convertAndDownloadImage(img, format, index) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const image = new Image();

    canvas.width = img.width;
    canvas.height = img.height;

    image.onload = () => {
      ctx.drawImage(image, 0, 0);

      canvas.toBlob((blob) => {
        const link = document.createElement('a');
        link.download = `converted_${index + 1}_${img.width}x${img.height}.${format}`;
        link.href = URL.createObjectURL(blob);
        const div = document.createElement('div');
        div.innerHTML = `<img src="${link.href}" class="result-img" alt="Converted">`;
        resultContainer.appendChild(div);
        if (index === images.length - 1) {
          link.click(); // Auto-download the last image
        }
      }, `image/${format}`, 1.0); // Quality 1.0 for lossless conversion
    };

    image.src = img.src;
  }

  function createBulkZip(format) {
    const zip = new JSZip();
    let processed = 0;

    images.forEach((img, index) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const image = new Image();

      canvas.width = img.width;
      canvas.height = img.height;

      image.onload = () => {
        ctx.drawImage(image, 0, 0);

        canvas.toBlob((blob) => {
          zip.file(`converted_${index + 1}_${img.width}x${img.height}.${format}`, blob);

          const div = document.createElement('div');
          const url = URL.createObjectURL(blob);
          div.innerHTML = `<img src="${url}" class="result-img" alt="Converted">`;
          resultContainer.appendChild(div);

          processed++;
          if (processed === images.length) {
            zip.generateAsync({ type: 'blob' }).then(content => {
              saveAs(content, 'converted_images.zip');
            });
          }
        }, `image/${format}`, 1.0);
      };

      image.src = img.src;
    });
  }

  function getAcceptType() {
    switch (currentFeature) {
      case 'svg-converter': return 'image/svg+xml';
      case 'png-converter': return 'image/png';
      case 'jpg-converter': return 'image/jpeg';
      case 'gif-converter': return 'image/gif';
      case 'webp-converter': return 'image/webp';
      case 'bmp-converter': return 'image/bmp';
      default: return 'image/*';
    }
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
});