document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const uploadBox = document.getElementById('uploadBox');
  const fileInput = document.getElementById('memeFile');
  const urlInput = document.getElementById('urlInput');
  const urlSubmit = document.getElementById('urlSubmit');
  const imagePreview = document.getElementById('imagePreview');
  const previewContainer = document.getElementById('previewContainer');
  const removeBtn = document.getElementById('removeBtn');
  const replaceBtn = document.getElementById('replaceBtn');
  const memeControls = document.getElementById('memeControls');
  const textInput = document.getElementById('textInput');
  const addTextBtn = document.getElementById('addTextBtn');
  const emojiBtn = document.getElementById('emojiBtn');
  const emojiPicker = document.getElementById('emojiPicker');
  const fontSelector = document.getElementById('fontSelector');
  const textColorPicker = document.getElementById('textColorPicker');
  const textSize = document.getElementById('textSize');
  const doMeme = document.getElementById('doMeme');
  const resultPreview = document.getElementById('resultPreview');
  const resultContainer = document.getElementById('resultContainer');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const uploadSection = document.getElementById('uploadSection');
  const featureLinks = document.querySelectorAll('.feature-list a');
  const footerLinks = document.querySelectorAll('.footer-links a');
  
  // Feature controls
  const colorPickerControls = document.getElementById('colorPickerControls');
  const rotateControls = document.getElementById('rotateControls');
  const flipControls = document.getElementById('flipControls');
  const enlargeControls = document.getElementById('enlargeControls');
  const rotateLeftBtn = document.getElementById('rotateLeftBtn');
  const rotateRightBtn = document.getElementById('rotateRightBtn');
  const rotateSlider = document.getElementById('rotateSlider');
  const rotateValue = document.getElementById('rotateValue');
  const flipHorizontalBtn = document.getElementById('flipHorizontalBtn');
  const flipVerticalBtn = document.getElementById('flipVerticalBtn');
  const enlargeSlider = document.getElementById('enlargeSlider');
  const enlargeValue = document.getElementById('enlargeValue');
  
  // Color picker elements
  const colorPickerCanvas = document.getElementById('colorPickerCanvas');
  const colorPreview = document.getElementById('colorPreview');
  const hexValue = document.getElementById('hexValue');
  const rgbValue = document.getElementById('rgbValue');
  const hslValue = document.getElementById('hslValue');
  
  // State management
  let images = [];
  let currentFeature = 'meme-generator';
  let textElements = [];
  let isDragging = false;
  let dragTarget = null;
  let offsetX, offsetY;
  let rotationAngle = 0;
  let flipState = { horizontal: false, vertical: false };
  let scaleFactor = 1;
  let imageAspectRatio = 1;
  
  // Initialize the application
  init();
  
  function init() {
    // Handle menu toggle for mobile
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });

    // Handle feature links in sidebar
    featureLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const feature = link.getAttribute('data-feature');
        setActiveFeature(feature);
      });
    });

    // Handle footer links
    footerLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        // Check if link points to current page or different page
        const href = link.getAttribute('href');
        const feature = link.getAttribute('data-feature');
        
        if (href.includes(window.location.pathname)) {
          // Same page, just set the feature
          e.preventDefault();
          setActiveFeature(feature);
          window.location.hash = feature;
        } else {
          // Different page, store the feature in sessionStorage
          sessionStorage.setItem('redirectFeature', feature);
        }
      });
    });

    // Check for redirect feature from other pages
    const redirectFeature = sessionStorage.getItem('redirectFeature');
    if (redirectFeature) {
      sessionStorage.removeItem('redirectFeature');
      setActiveFeature(redirectFeature);
      window.location.hash = redirectFeature;
    }

    // Set initial feature based on URL hash
    if (window.location.hash) {
      const feature = window.location.hash.substring(1);
      setActiveFeature(feature);
    } else {
      // Initialize the default feature
      setActiveFeature('meme-generator');
    }

    // Initialize event listeners
    initEventListeners();
    
    // Initialize color picker if it's the active feature
    if (currentFeature === 'color-picker') {
      initColorPicker();
    }
  }
  
  function initEventListeners() {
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

    // Add text functionality
    addTextBtn.addEventListener('click', () => {
      if (textInput.value.trim() === '') return;
      
      addTextElement(textInput.value);
      textInput.value = '';
    });

    // Emoji button functionality
    emojiBtn.addEventListener('click', () => {
      emojiPicker.style.display = emojiPicker.style.display === 'none' ? 'block' : 'none';
    });

    // Emoji selection - add directly to canvas
    document.querySelectorAll('.emoji-list span').forEach(emoji => {
      emoji.addEventListener('click', () => {
        addTextElement(emoji.textContent);
        emojiPicker.style.display = 'none';
      });
    });

    // Update text properties when controls change
    fontSelector.addEventListener('change', updateSelectedText);
    textColorPicker.addEventListener('change', updateSelectedText);
    textSize.addEventListener('input', updateSelectedText);

    // Rotation functionality
    rotateLeftBtn.addEventListener('click', () => {
      rotationAngle -= 90;
      if (rotationAngle < -360) rotationAngle = 0;
      rotateSlider.value = rotationAngle;
      rotateValue.textContent = rotationAngle;
      applyTransformations();
    });

    rotateRightBtn.addEventListener('click', () => {
      rotationAngle += 90;
      if (rotationAngle > 360) rotationAngle = 0;
      rotateSlider.value = rotationAngle;
      rotateValue.textContent = rotationAngle;
      applyTransformations();
    });

    rotateSlider.addEventListener('input', () => {
      rotationAngle = parseInt(rotateSlider.value);
      rotateValue.textContent = rotationAngle;
      applyTransformations();
    });

    // Flip functionality
    flipHorizontalBtn.addEventListener('click', () => {
      flipState.horizontal = !flipState.horizontal;
      applyTransformations();
    });

    flipVerticalBtn.addEventListener('click', () => {
      flipState.vertical = !flipState.vertical;
      applyTransformations();
    });

    // Enlarge functionality
    enlargeSlider.addEventListener('input', () => {
      scaleFactor = parseInt(enlargeSlider.value) / 100;
      enlargeValue.textContent = parseInt(enlargeSlider.value);
      applyTransformations();
    });

    // Handle remove button
    removeBtn.addEventListener('click', () => {
      resetUploadSection();
    });

    // Handle replace button and popup
    replaceBtn.addEventListener('click', showReplacePopup);

    // Drag and drop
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

    // Generate meme and download
    doMeme.addEventListener('click', generateMeme);
  }

  function setActiveFeature(feature) {
    // Update URL hash
    window.location.hash = feature;
    currentFeature = feature;
    
    // Update active state in sidebar
    featureLinks.forEach(link => {
      if (link.getAttribute('data-feature') === feature) {
        link.classList.add('feature-active');
      } else {
        link.classList.remove('feature-active');
      }
    });
    
    // Update UI based on feature
    updateFeatureUI();
  }

  function updateFeatureUI() {
    // Hide all feature controls
    memeControls.style.display = 'none';
    colorPickerControls.style.display = 'none';
    rotateControls.style.display = 'none';
    flipControls.style.display = 'none';
    enlargeControls.style.display = 'none';
    
    // Show/hide remove and replace buttons based on feature
    if (currentFeature === 'color-picker') {
      removeBtn.style.display = 'none';
      replaceBtn.style.display = 'none';
    } else {
      removeBtn.style.display = 'block';
      replaceBtn.style.display = 'block';
    }
    
    // Show controls for current feature
    switch(currentFeature) {
      case 'meme-generator':
        memeControls.style.display = 'block';
        // Show upload section if no image
        if (images.length === 0) {
          uploadSection.style.display = 'block';
          imagePreview.style.display = 'none';
        } else {
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
        }
        break;
      case 'color-picker':
        colorPickerControls.style.display = 'block';
        // Hide upload section and show color picker
        uploadSection.style.display = 'none';
        imagePreview.style.display = 'block';
        initColorPicker();
        break;
      case 'rotate-image':
        rotateControls.style.display = 'block';
        // Show upload section if no image
        if (images.length === 0) {
          uploadSection.style.display = 'block';
          imagePreview.style.display = 'none';
        } else {
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
        }
        break;
      case 'flip-image':
        flipControls.style.display = 'block';
        // Show upload section if no image
        if (images.length === 0) {
          uploadSection.style.display = 'block';
          imagePreview.style.display = 'none';
        } else {
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
        }
        break;
      case 'image-enlarger':
        enlargeControls.style.display = 'block';
        // Show upload section if no image
        if (images.length === 0) {
          uploadSection.style.display = 'block';
          imagePreview.style.display = 'none';
        } else {
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
        }
        break;
    }
  }

  // Handle files (initial and replace upload)
  function handleFiles(files) {
    images = []; // Reset images array to replace
    previewContainer.innerHTML = '';
    textElements = [];
    rotationAngle = 0;
    flipState = { horizontal: false, vertical: false };
    scaleFactor = 1;
    
    const validFiles = Array.from(files).filter(file =>
      file.size <= 10 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)
    );
    
    if (validFiles.length === 0) {
      showError('No valid files. Max 10MB, JPG, PNG, GIF, or WEBP only.');
      return;
    }
    
    // Limit to first file for meme features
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
          
          // Store aspect ratio for positioning calculations
          imageAspectRatio = img.width / img.height;
          
          setupImagePreview();
          uploadSection.style.display = 'none';
          imagePreview.style.display = 'block';
          
          // Show appropriate controls based on current feature
          updateFeatureUI();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Handle URLs (initial and replace upload)
  function handleUrls(urls) {
    images = []; // Reset images array to replace
    previewContainer.innerHTML = '';
    textElements = [];
    rotationAngle = 0;
    flipState = { horizontal: false, vertical: false };
    scaleFactor = 1;
    
    // Limit to first URL for meme features
    const firstUrl = urls.slice(0, 1);
    Promise.all(firstUrl.map(url => fetch(url, { mode: 'cors' })
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.blob();
      })
      .then(blob => new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      }))
      .catch(error => {
        console.error('Fetch error for URL:', url, error);
        return null;
      })
    )).then(results => {
      const validResults = results.filter(result => result !== null);
      if (validResults.length === 0) {
        showError('No valid images fetched from the provided URL(s).');
        return;
      }
      handleFiles(validResults.map(data => new File([data], `image_${Date.now()}.png`, { type: 'image/png' })));
    });
  }

  // Setup image preview
  function setupImagePreview() {
    previewContainer.innerHTML = '';
    
    if (images.length === 0) return;
    
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'preview-img';
      
      // Calculate dimensions to maintain aspect ratio
      const maxWidth = 600;
      const maxHeight = 400;
      
      let width = img.width;
      let height = img.height;
      
      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }
      
      if (height > maxHeight) {
        width = (maxHeight / height) * width;
        height = maxHeight;
      }
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      previewContainer.appendChild(canvas);
      
      // Setup for other features
      if (currentFeature === 'color-picker') {
        initColorPicker();
      }
    };
    img.src = images[0].src;
  }

  // Add text element to preview
  function addTextElement(text) {
    if (images.length === 0) {
      showError('Please upload an image first.');
      return;
    }
    
    const textElement = document.createElement('div');
    textElement.className = 'text-element';
    textElement.textContent = text;
    textElement.style.fontFamily = fontSelector.value;
    textElement.style.color = textColorPicker.value;
    textElement.style.fontSize = `${textSize.value}px`;
    
    // Calculate position to stay within image boundaries
    const canvas = previewContainer.querySelector('canvas');
    if (!canvas) return;
    
    const canvasRect = canvas.getBoundingClientRect();
    const containerRect = previewContainer.getBoundingClientRect();
    
    // Position in the center
    const x = (containerRect.width - canvas.offsetWidth) / 2 + (canvas.offsetWidth / 2) - 50;
    const y = (containerRect.height - canvas.offsetHeight) / 2 + (canvas.offsetHeight / 2) - 20;
    
    textElement.style.left = `${x}px`;
    textElement.style.top = `${y}px`;
    
    // Add event listeners
    textElement.addEventListener('mousedown', startDrag);
    textElement.addEventListener('dblclick', () => {
      textInput.value = textElement.textContent;
      textElement.remove();
      const index = textElements.indexOf(textElement);
      if (index > -1) {
        textElements.splice(index, 1);
      }
    });
    
    // Add right-click context menu for deletion
    textElement.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      textElement.remove();
      const index = textElements.indexOf(textElement);
      if (index > -1) {
        textElements.splice(index, 1);
      }
    });
    
    previewContainer.appendChild(textElement);
    textElements.push(textElement);
  }

  // Drag functionality for text elements
  function startDrag(e) {
    if (e.button !== 0) return; // Only left click
    
    isDragging = true;
    dragTarget = e.target;
    offsetX = e.clientX - dragTarget.getBoundingClientRect().left;
    offsetY = e.clientY - dragTarget.getBoundingClientRect().top;
    
    // Select this element
    document.querySelectorAll('.text-element').forEach(el => {
      el.classList.remove('selected');
    });
    dragTarget.classList.add('selected');
    
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', stopDrag);
  }

  function drag(e) {
    if (!isDragging) return;
    
    const containerRect = previewContainer.getBoundingClientRect();
    const canvas = previewContainer.querySelector('canvas');
    if (!canvas) return;
    
    const canvasRect = canvas.getBoundingClientRect();
    
    const x = e.clientX - containerRect.left - offsetX;
    const y = e.clientY - containerRect.top - offsetY;
    
    // Constrain to canvas bounds (considering the canvas position within the container)
    const canvasLeft = (containerRect.width - canvas.offsetWidth) / 2;
    const canvasTop = (containerRect.height - canvas.offsetHeight) / 2;
    
    const minX = canvasLeft;
    const maxX = canvasLeft + canvas.offsetWidth - dragTarget.offsetWidth;
    const minY = canvasTop;
    const maxY = canvasTop + canvas.offsetHeight - dragTarget.offsetHeight;
    
    dragTarget.style.left = `${Math.max(minX, Math.min(x, maxX))}px`;
    dragTarget.style.top = `${Math.max(minY, Math.min(y, maxY))}px`;
  }

  function stopDrag() {
    isDragging = false;
    document.removeEventListener('mousemove', drag);
    document.removeEventListener('mouseup', stopDrag);
  }

  // Update text properties when controls change
  function updateSelectedText() {
    const selected = document.querySelector('.text-element.selected');
    if (selected) {
      selected.style.fontFamily = fontSelector.value;
      selected.style.color = textColorPicker.value;
      selected.style.fontSize = `${textSize.value}px`;
    }
  }

  // Initialize color picker
  function initColorPicker() {
    if (!colorPickerCanvas) return;
    
    const ctx = colorPickerCanvas.getContext('2d');
    
    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, colorPickerCanvas.width, 0);
    gradient.addColorStop(0, 'rgb(255, 0, 0)');
    gradient.addColorStop(0.15, 'rgb(255, 0, 255)');
    gradient.addColorStop(0.33, 'rgb(0, 0, 255)');
    gradient.addColorStop(0.49, 'rgb(0, 255, 255)');
    gradient.addColorStop(0.67, 'rgb(0, 255, 0)');
    gradient.addColorStop(0.84, 'rgb(255, 255, 0)');
    gradient.addColorStop(1, 'rgb(255, 0, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, colorPickerCanvas.width, colorPickerCanvas.height);
    
    // Add white to black gradient
    const grd = ctx.createLinearGradient(0, 0, 0, colorPickerCanvas.height);
    grd.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grd.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    grd.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    grd.addColorStop(1, 'rgba(0, 0, 0, 1)');
    
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, colorPickerCanvas.width, colorPickerCanvas.height);
    
    // Add click event to pick color
    colorPickerCanvas.addEventListener('click', (e) => {
      const rect = colorPickerCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const pixel = ctx.getImageData(x, y, 1, 1).data;
      const r = pixel[0];
      const g = pixel[1];
      const b = pixel[2];
      
      // Update color preview
      colorPreview.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      
      // Update color values
      hexValue.value = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
      rgbValue.value = `rgb(${r}, ${g}, ${b})`;
      
      // Convert to HSL
      const hsl = rgbToHsl(r, g, b);
      hslValue.value = `hsl(${Math.round(hsl.h * 360)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`;
    });
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
      h = s = 0; // achromatic
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      
      h /= 6;
    }
    
    return { h, s, l };
  }

  // Apply transformations to image
  function applyTransformations() {
    const canvas = previewContainer.querySelector('canvas');
    if (!canvas) return;
    
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Save the context
      ctx.save();
      
      // Translate to center for rotation
      ctx.translate(canvas.width / 2, canvas.height / 2);
      
      // Apply rotation
      ctx.rotate(rotationAngle * Math.PI / 180);
      
      // Apply scale
      ctx.scale(scaleFactor, scaleFactor);
      
      // Apply flip
      ctx.scale(flipState.horizontal ? -1 : 1, flipState.vertical ? -1 : 1);
      
      // Draw image
      ctx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height);
      
      // Restore context
      ctx.restore();
    };
    img.src = images[0].src;
  }

  // Show replace popup
  function showReplacePopup() {
    const popup = document.createElement('div');
    popup.className = 'popup';
    popup.innerHTML = `
      <div class="popup-content">
        <h3>Upload New Image</h3>
        <div class="popup-options">
          <div class="popup-option-btn">
            <i class="fas fa-desktop"></i> Device
            <input type="file" class="file-input" id="popupFile" accept="image/*">
          </div>
          <div class="popup-option-btn" id="popupGoogleDriveBtn">
            <i class="fab fa-google-drive"></i> Google Drive
          </div>
          <div class="popup-option-btn" id="popupDropboxBtn">
            <i class="fab fa-dropbox"></i> Dropbox
          </div>
          <div class="url-upload">
            <input type="text" class="url-input" placeholder="Paste image URL" id="popupUrlInput">
            <button class="url-submit" id="popupUrlSubmit">Upload</button>
          </div>
        </div>
        <button class="close-btn" id="closePopup">Close</button>
      </div>
    `;
    document.body.appendChild(popup);
    popup.style.display = 'flex';

    const popupFile = document.getElementById('popupFile');
    const popupUrlInput = document.getElementById('popupUrlInput');
    const popupUrlSubmit = document.getElementById('popupUrlSubmit');
    const closePopup = document.getElementById('closePopup');

    // Handle file upload in popup
    popupFile.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      popup.remove();
    });

    // Handle URL submit in popup
    popupUrlSubmit.addEventListener('click', () => {
      const url = popupUrlInput.value.trim();
      if (url) {
        handleUrls([url]);
        popup.remove();
      } else {
        showError('Please enter a valid URL.');
      }
    });

    // Handle close button
    closePopup.addEventListener('click', () => {
      popup.remove();
    });
  }

  // Generate meme and download
  function generateMeme() {
    if (images.length === 0) {
      showError('Please upload an image first.');
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const image = new Image();
    
    image.onload = () => {
      // Set canvas to original image dimensions
      canvas.width = image.width;
      canvas.height = image.height;
      
      // Apply transformations
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rotationAngle * Math.PI / 180);
      ctx.scale(scaleFactor * (flipState.horizontal ? -1 : 1), scaleFactor * (flipState.vertical ? -1 : 1));
      ctx.drawImage(image, -image.width / 2, -image.height / 2, image.width, image.height);
      ctx.restore();
      
      // Add text elements with proper positioning
      textElements.forEach(textElement => {
        const previewCanvas = previewContainer.querySelector('canvas');
        if (!previewCanvas) return;
        
        // Calculate the position relative to the original image
        const previewRect = previewCanvas.getBoundingClientRect();
        const containerRect = previewContainer.getBoundingClientRect();
        
        // Calculate the offset of the canvas within the container
        const canvasLeft = (containerRect.width - previewCanvas.offsetWidth) / 2;
        const canvasTop = (containerRect.height - previewCanvas.offsetHeight) / 2;
        
        // Calculate the position of the text relative to the canvas
        const textLeft = parseFloat(textElement.style.left) - canvasLeft;
        const textTop = parseFloat(textElement.style.top) - canvasTop;
        
        // Calculate the scale factor between preview and original image
        const scaleX = image.width / previewCanvas.width;
        const scaleY = image.height / previewCanvas.height;
        
        // Apply the scale to get the position on the original image
        const x = textLeft * scaleX;
        const y = textTop * scaleY;
        
        // Calculate font size scaling
        const fontSize = parseFloat(textElement.style.fontSize) * Math.min(scaleX, scaleY);
        
        ctx.font = `${fontSize}px ${textElement.style.fontFamily}`;
        ctx.fillStyle = textElement.style.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        
        // Add text shadow for better visibility
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        
        ctx.fillText(textElement.textContent, x, y);
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
      });
      
      // Create download link
      const link = document.createElement('a');
      link.download = `meme_${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      
      // Show result preview
      resultPreview.style.display = 'block';
      resultContainer.innerHTML = '';
      const resultImg = document.createElement('img');
      resultImg.src = link.href;
      resultImg.className = 'result-img';
      resultContainer.appendChild(resultImg);
      
      // Auto-download
      link.click();
    };
    
    image.src = images[0].src;
  }

  function resetUploadSection() {
    imagePreview.style.display = 'none';
    uploadSection.style.display = 'block';
    memeControls.style.display = 'none';
    colorPickerControls.style.display = 'none';
    rotateControls.style.display = 'none';
    flipControls.style.display = 'none';
    enlargeControls.style.display = 'none';
    resultPreview.style.display = 'none';
    previewContainer.innerHTML = '';
    resultContainer.innerHTML = '';
    images = [];
    fileInput.value = '';
    urlInput.value = '';
    textInput.value = '';
    textElements = [];
    rotationAngle = 0;
    flipState = { horizontal: false, vertical: false };
    scaleFactor = 1;
    rotateSlider.value = 0;
    rotateValue.textContent = '0';
    enlargeSlider.value = 100;
    enlargeValue.textContent = '100';
    
    // Show remove/replace buttons for non-color-picker features
    removeBtn.style.display = 'block';
    replaceBtn.style.display = 'block';
    
    // Update UI based on current feature
    updateFeatureUI();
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
    errorDiv.style.cssText = `
      background: #fef2f2;
      color: #b91c1c;
      padding: 1rem;
      border-radius: 8px;
      margin: 1rem 0;
      border: 1px solid #fecaca;
    `;
    
    uploadSection.parentNode.insertBefore(errorDiv, uploadSection.nextSibling);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }
});