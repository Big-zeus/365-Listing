const state = {
  mode: 'landing',
  token: null,
  role: null,
  userId: null,
  isLogin: false,
  reviewDrafts: {},
  userLocation: ''
};

const els = {
  landing: document.getElementById('landing'),
  auth: document.getElementById('auth'),
  browse: document.getElementById('browse'),
  dashboard: document.getElementById('dashboard'),
  admin: document.getElementById('admin'),
  browseBtn: document.getElementById('browseBtn'),
  listBtn: document.getElementById('listBtn'),
  adminBtn: document.getElementById('adminBtn'),
  roleSelect: document.getElementById('roleSelect'),
  authTitle: document.getElementById('authTitle'),
  businessExtra: document.getElementById('businessExtra'),
  submitAuth: document.getElementById('submitAuth'),
  switchAuth: document.getElementById('switchAuth'),
  backFromAuth: document.getElementById('backFromAuth'),
  authMessage: document.getElementById('authMessage'),
  businessList: document.getElementById('businessList'),
  goHomeFromBrowse: document.getElementById('goHomeFromBrowse'),
  goHomeFromDash: document.getElementById('goHomeFromDash'),
  logoutBtn: document.getElementById('logoutBtn'),
  saveListing: document.getElementById('saveListing'),
  dashboardMessage: document.getElementById('dashboardMessage'),
  ownedListings: document.getElementById('ownedListings'),
  categoryFilter: document.getElementById('categoryFilter'),
  searchBtn: document.getElementById('searchBtn'),
  findNearbyBtn: document.getElementById('findNearbyBtn'),
  locationSearch: document.getElementById('locationSearch'),
  currentLocationText: document.getElementById('currentLocationText'),
  browseMessage: document.getElementById('browseMessage'),
  adminTotalUsers: document.getElementById('adminTotalUsers'),
  adminTotalBusinesses: document.getElementById('adminTotalBusinesses'),
  adminBusinessUsers: document.getElementById('adminBusinessUsers'),
  adminAudienceUsers: document.getElementById('adminAudienceUsers'),
  refreshStats: document.getElementById('refreshStats'),
  logoutAdminBtn: document.getElementById('logoutAdminBtn'),
  goHomeFromAdmin: document.getElementById('goHomeFromAdmin'),
};

const formFields = {
  email: document.getElementById('email'),
  password: document.getElementById('password'),
  businessName: document.getElementById('businessName'),
  businessDescription: document.getElementById('businessDescription'),
  externalLink: document.getElementById('externalLink'),
  category: document.getElementById('category'),
  theme: document.getElementById('theme'),
  profileImage: document.getElementById('profileImage'),
  imagePreview: document.getElementById('imagePreview'),
  previewImg: document.getElementById('previewImg'),
  removeImage: document.getElementById('removeImage'),
  bizName: document.getElementById('bizName'),
  bizDesc: document.getElementById('bizDesc'),
  bizLink: document.getElementById('bizLink'),
  bizCategory: document.getElementById('bizCategory'),
  bizTheme: document.getElementById('bizTheme'),
  bizLocation: document.getElementById('bizLocation'),
  bizAvailable: document.getElementById('bizAvailable'),
  bizImage: document.getElementById('bizImage'),
  bizImagePreview: document.getElementById('bizImagePreview'),
  bizPreviewImg: document.getElementById('bizPreviewImg'),
  bizRemoveImage: document.getElementById('bizRemoveImage'),
};

function showView(view) {
  ['landing','auth','browse','dashboard','admin'].forEach((v) => {
    els[v].classList.toggle('hidden', v !== view);
  });
  state.mode = view;
}

function setAuthMode(isLogin) {
  state.isLogin = isLogin;
  els.authTitle.textContent = isLogin ? 'Log In' : 'Sign Up';
  els.submitAuth.textContent = isLogin ? 'Log In' : 'Sign Up';
  els.switchAuth.textContent = isLogin ? 'Create a new account' : 'Already have an account? Log In';
  // Update business fields visibility based on new login state
  setRole(state.role);
}

function setRole(role) {
  state.role = role;
  // Hide business fields for audience users and admin, or when logging in (business users don't need to fill them during login)
  const shouldHideBusinessFields = role === 'audience' || role === 'admin' || state.isLogin;
  els.businessExtra.classList.toggle('hidden', shouldHideBusinessFields);
}

function previewImage(fileInput, previewContainer, previewImg, removeBtn) {
  const file = fileInput.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      previewContainer.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }
}

function removeImage(fileInput, previewContainer) {
  fileInput.value = '';
  previewContainer.classList.add('hidden');
}

function clearImagePreviews() {
  // Clear signup form image
  formFields.profileImage.value = '';
  formFields.imagePreview.classList.add('hidden');

  // Clear dashboard form image
  formFields.bizImage.value = '';
  formFields.bizImagePreview.classList.add('hidden');
}

function setMessage(element, message, isError = true) {
  element.textContent = message;
  element.className = isError ? 'message' : 'message success';
}

function renderStars(value) {
  const rating = Math.round(value || 0);
  return Array.from({ length: 5 }, (_, i) => `
    <span class="star${i < rating ? ' active' : ''}">★</span>
  `).join('');
}

window.toggleReviewForm = function (id) {
  const element = document.getElementById(`reviewForm-${id}`);
  if (element) {
    element.classList.toggle('hidden');
  }
};

window.toggleReviewList = function (id) {
  const list = document.getElementById(`allReviews-${id}`);
  const button = document.getElementById(`reviewToggle-${id}`);
  if (list && button) {
    list.classList.toggle('hidden');
    button.textContent = list.classList.contains('hidden') ? 'View all reviews' : 'Hide reviews';
  }
};

window.setReviewRating = function (id, rating) {
  state.reviewDrafts[id] = state.reviewDrafts[id] || {};
  state.reviewDrafts[id].rating = rating;
  loadBusinesses(els.categoryFilter.value);
};

window.updateReviewComment = function (id, comment) {
  state.reviewDrafts[id] = state.reviewDrafts[id] || {};
  state.reviewDrafts[id].comment = comment;
};

window.submitReview = async function (id) {
  const draft = state.reviewDrafts[id] || {};
  const rating = draft.rating;
  const comment = draft.comment;

  if (!rating || rating < 1 || rating > 5) {
    return setMessage(els.browseMessage, 'Please select a star rating.');
  }
  if (!comment || !comment.trim()) {
    return setMessage(els.browseMessage, 'Please add a review comment.');
  }

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) {
      headers['Authorization'] = 'Bearer ' + state.token;
    }

    const response = await fetch(`/api/businesses/${id}/reviews`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ rating, comment })
    });
    const result = await response.json();
    if (!response.ok) throw result;
    setMessage(els.browseMessage, 'Review submitted successfully', false);
    delete state.reviewDrafts[id];
    await loadBusinesses(els.categoryFilter.value);
  } catch (err) {
    setMessage(els.browseMessage, err.error || err.message || 'Review submit failed');
  }
};

async function api(path, options = {}) {
  const headers = options.headers || {};
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;

  try {
    const res = await fetch('/api' + path, { ...options, headers: { 'Content-Type': 'application/json', ...headers } });
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
  } catch (err) {
    if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
      throw { error: 'Unable to reach backend API. Is the server running on http://localhost:3000?' };
    }
    throw err;
  }
}

async function loadAdminStats() {
  try {
    const stats = await api('/stats', { method: 'GET' });
    els.adminTotalUsers.textContent = stats.totalUsers;
    els.adminTotalBusinesses.textContent = stats.totalBusinesses;
    els.adminBusinessUsers.textContent = stats.businessUsers;
    els.adminAudienceUsers.textContent = stats.audienceUsers;
  } catch (err) {
    // Show error for admin since they need to see stats
    console.log('Could not load admin stats:', err);
    setMessage(els.authMessage, 'Failed to load statistics');
  }
}

async function loadBusinesses(categoryFilter = '') {
  try {
    const businesses = await api('/businesses', { method: 'GET' });
    let filteredBusinesses = businesses;
    if (categoryFilter) {
      filteredBusinesses = filteredBusinesses.filter(b => b.category === categoryFilter);
    }

    const locationFilter = state.userLocation && state.userLocation.trim().toLowerCase();
    if (locationFilter) {
      filteredBusinesses = filteredBusinesses.filter((b) => b.location && b.location.toLowerCase().includes(locationFilter));
    }

    els.browseMessage.textContent = '';
    els.browseMessage.className = 'message';

    if (!filteredBusinesses.length) {
      const emptyText = locationFilter
        ? `No businesses found near “${state.userLocation}”. Try a different location or check your spelling.`
        : 'No businesses found for that filter.';
      els.businessList.innerHTML = `<p>${emptyText}</p>`;
      return;
    }

    els.businessList.innerHTML = filteredBusinesses.map((b) => {
      const isNearby = locationFilter && b.location && b.location.toLowerCase().includes(locationFilter);
      const stars = renderStars(b.avgRating);
      const reviewForm = !state.token || (state.role !== 'business' && state.role !== 'admin') ? `
        <button onclick="toggleReviewForm('${b.id}')" class="secondary">Rate & Review</button>
        <div id="reviewForm-${b.id}" class="review-form hidden">
          <div class="review-stars">
            ${[1, 2, 3, 4, 5].map((i) => `
              <button type="button" class="star-btn${(state.reviewDrafts[b.id]?.rating || 0) >= i ? ' active' : ''}" onclick="setReviewRating('${b.id}', ${i})">★</button>
            `).join('')}
          </div>
          <textarea id="reviewComment-${b.id}" placeholder="Leave a review..." oninput="updateReviewComment('${b.id}', this.value)">${state.reviewDrafts[b.id]?.comment || ''}</textarea>
          <button onclick="submitReview('${b.id}')" class="primary">Submit Review</button>
        </div>
      ` : '';

      const reviewList = b.reviews && b.reviews.length ? `
        <div class="review-list">
          ${b.reviews.slice(0, 2).map((review) => `
            <div class="review-item">
              <div class="review-stars">${renderStars(review.rating)}</div>
              <p class="review-text">${review.comment}</p>
            </div>
          `).join('')}
          ${b.reviews.length > 2 ? `
            <p class="review-more">Showing 2 of ${b.reviewCount} reviews.</p>
            <div id="allReviews-${b.id}" class="review-list-hidden hidden">
              ${b.reviews.slice(2).map((review) => `
                <div class="review-item">
                  <div class="review-stars">${renderStars(review.rating)}</div>
                  <p class="review-text">${review.comment}</p>
                </div>
              `).join('')}
            </div>
            <button type="button" id="reviewToggle-${b.id}" class="link review-toggle" onclick="toggleReviewList('${b.id}')">View all reviews</button>
          ` : ''}
          ${b.reviewCount > b.reviews.length ? `<p class="review-more">Showing latest ${b.reviews.length} of ${b.reviewCount} reviews.</p>` : ''}
        </div>
      ` : '<p class="review-empty">No reviews yet.</p>';

      return `
      <div class="business-card-wrapper theme-bg-${b.theme || 'premium-dark'} ${isNearby ? 'nearby' : ''}">
        <div class="business-card theme-${b.theme || 'premium-dark'}">
          ${b.profileImage ? `<img src="${b.profileImage}" alt="${b.name} logo" class="business-image" onerror="this.style.display='none'" />` : ''}
          <div class="business-header">
            <h4>${b.name}</h4>
            <span class="badge ${b.available ? 'badge-available' : 'badge-offline'}">${b.available ? 'Available now' : 'Not available'}</span>
          </div>
          <p class="category">${b.category || 'Uncategorized'}</p>
          <p>${b.description}</p>
          <div class="business-meta">
            <span class="location-label"><svg viewBox="0 0 24 24" class="location-icon" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>${b.location || 'Location not set'}</span>
            <span>${stars} ${b.reviewCount ? `<strong>${b.reviewCount}</strong> review${b.reviewCount === 1 ? '' : 's'}` : 'No reviews yet'}</span>
          </div>
          <a href="${b.externalLink}" target="_blank">Visit External Page</a>
          ${reviewList}
          ${reviewForm}
        </div>
      </div>
    `;
    }).join('');

    if (!filteredBusinesses.length) {
      els.businessList.innerHTML = '<p>No businesses found for that filter.</p>';
    }
  } catch (err) {
    setMessage(els.browseMessage, err.error || 'Could not fetch businesses');
  }
}

async function loadOwnedBusinesses() {
  try {
    const businesses = await api('/businesses', { method: 'GET' });
    const owned = businesses.filter((b) => b.ownerId === state.userId);
    els.ownedListings.innerHTML = owned.length
      ? owned.map((b) => `
        <div class="business-card-wrapper theme-bg-${b.theme || 'premium-dark'}">
          <div class="business-card theme-${b.theme || 'premium-dark'}">
            ${b.profileImage ? `<img src="${b.profileImage}" alt="${b.name} logo" class="business-image" onerror="this.style.display='none'" />` : ''}
            <div class="business-header">
              <h4>${b.name}</h4>
              <span class="badge ${b.available ? 'badge-available' : 'badge-offline'}">${b.available ? 'Available now' : 'Not available'}</span>
            </div>
            <p class="category">${b.category || 'Uncategorized'}</p>
            <p>${b.description}</p>
            <div class="business-meta">
              <span class="location-label"><svg viewBox="0 0 24 24" class="location-icon" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>${b.location || 'Location not set'}</span>
              <span>${renderStars(b.avgRating || 0)} ${b.reviewCount ? `<strong>${b.reviewCount}</strong> review${b.reviewCount === 1 ? '' : 's'}` : 'No reviews yet'}</span>
            </div>
            <a href="${b.externalLink}" target="_blank">Visit External Page</a>
            <button onclick="editListing('${b.id}')" class="secondary">Edit</button>
            <button onclick="deleteListing('${b.id}')" class="danger">Delete</button>
          </div>
        </div>
      `).join('')
      : '<p>No businesses yet.</p>';
  } catch (err) {
    setMessage(els.dashboardMessage, err.error || 'Could not fetch your listings');
  }
}

window.editListing = async function (id) {
  try {
    const all = await api('/businesses', { method: 'GET' });
    const found = all.find((b) => b.id === id);
    if (!found) throw { error: 'Business not found' };
    formFields.bizName.value = found.name;
    formFields.bizDesc.value = found.description;
    formFields.bizLink.value = found.externalLink;
    formFields.bizCategory.value = found.category || '';
    formFields.bizTheme.value = found.theme || 'premium-dark';
    formFields.bizLocation.value = found.location || '';
    formFields.bizAvailable.value = found.available ? 'true' : 'false';
    formFields.bizName.dataset.editId = id;

    // Clear any existing image preview
    formFields.bizImage.value = '';
    formFields.bizImagePreview.classList.add('hidden');

    // If business has an image, show it in preview
    if (found.profileImage) {
      formFields.bizPreviewImg.src = found.profileImage;
      formFields.bizImagePreview.classList.remove('hidden');
    }
  } catch (err) {
    setMessage(els.dashboardMessage, err.error || 'Unable to edit');
  }
};

window.deleteListing = async function (id) {
  if (!confirm('Delete this listing?')) return;
  try {
    await api(`/businesses/${id}`, { method: 'DELETE' });
    await loadOwnedBusinesses();
    setMessage(els.dashboardMessage, 'Deleted successfully', false);
  } catch (err) {
    setMessage(els.dashboardMessage, err.error || 'Delete failed');
  }
};

els.browseBtn.addEventListener('click', () => {
  showView('browse');
  loadBusinesses();
});

els.listBtn.addEventListener('click', () => {
  showView('auth');
  setRole('business');
  setAuthMode(false);
});

els.adminBtn.addEventListener('click', () => {
  showView('auth');
  setRole('admin');
  setAuthMode(true); // Start with login for admin
});

els.roleSelect.addEventListener('change', (e) => setRole(e.target.value));

els.switchAuth.addEventListener('click', () => setAuthMode(!state.isLogin));

els.backFromAuth.addEventListener('click', () => showView('landing'));

els.searchBtn.addEventListener('click', () => {
  const selectedCategory = els.categoryFilter.value;
  state.userLocation = els.locationSearch.value.trim();
  if (state.userLocation) {
    els.currentLocationText.textContent = `Searching near “${state.userLocation}”`;
  } else {
    els.currentLocationText.textContent = '';
  }
  loadBusinesses(selectedCategory);
});

els.findNearbyBtn.addEventListener('click', () => {
  const locationValue = els.locationSearch.value.trim();
  if (!locationValue) {
    setMessage(els.browseMessage, 'Type a city or area to find nearby businesses.');
    return;
  }
  state.userLocation = locationValue;
  els.currentLocationText.textContent = `Showing businesses near “${locationValue}”`;
  setMessage(els.browseMessage, '', false);
  loadBusinesses(els.categoryFilter.value);
});

els.logoutBtn.addEventListener('click', () => {
  state.token = null;
  state.role = null;
  state.userId = null;
  showView('landing');
});

els.refreshStats.addEventListener('click', () => {
  loadAdminStats();
});

els.logoutAdminBtn.addEventListener('click', () => {
  state.token = null;
  state.role = null;
  state.userId = null;
  showView('landing');
});

els.goHomeFromAdmin.addEventListener('click', () => showView('landing'));

els.goHomeFromBrowse.addEventListener('click', () => {
  if (state.role === 'business' && state.token) {
    showView('dashboard');
    loadOwnedBusinesses();
  } else if (state.role === 'admin' && state.token) {
    showView('admin');
    loadAdminStats();
  } else {
    showView('landing');
  }
});

els.goHomeFromDash.addEventListener('click', () => showView('landing'));

els.submitAuth.addEventListener('click', async () => {
  const email = formFields.email.value.trim();
  const pw = formFields.password.value.trim();

  if (!email || !pw) {
    return setMessage(els.authMessage, 'Email and password required');
  }

  try {
    if (state.isLogin) {
      const res = await api('/login', { method: 'POST', body: JSON.stringify({ email, password: pw }) });
      if (!res || !res.token) {
        throw { error: 'Login response invalid' };
      }
      state.token = res.token;
      state.role = res.role || state.role || 'audience';
      state.userId = res.userId;
      setMessage(els.authMessage, 'Logged in successfully', false);
      if (state.role === 'business') {
        showView('dashboard');
        await loadOwnedBusinesses();
      } else if (state.role === 'admin') {
        showView('admin');
        await loadAdminStats();
      } else {
        showView('browse');
        await loadBusinesses();
      }
    } else {
      const body = { email, password: pw, role: state.role };
      if (state.role === 'business') {
        body.businessName = formFields.businessName.value.trim();
        body.description = formFields.businessDescription.value.trim();
        body.externalLink = formFields.externalLink.value.trim();
        body.category = formFields.category.value;
        body.theme = formFields.theme.value;
      }
      const res = await api('/signup', { method: 'POST', body: JSON.stringify(body) });
      state.token = res.token;
      state.role = res.role;
      state.userId = res.userId;
      setMessage(els.authMessage, 'Signed up successfully', false);

      if (state.role === 'business') {
        showView('dashboard');
        loadOwnedBusinesses();
      } else if (state.role === 'admin') {
        showView('admin');
        loadAdminStats();
      } else {
        showView('browse');
        loadBusinesses();
      }
    }
  } catch (err) {
    console.error('Auth error', err);
    setMessage(els.authMessage, err.error || err.message || 'Authentication failed');
  }
});

els.saveListing.addEventListener('click', async () => {
  if (!state.token || state.role !== 'business') {
    return setMessage(els.dashboardMessage, 'Sign in as business user first');
  }

  const name = formFields.bizName.value.trim();
  const description = formFields.bizDesc.value.trim();
  const externalLink = formFields.bizLink.value.trim();
  const category = formFields.bizCategory.value;
  const theme = formFields.bizTheme.value;
  const location = formFields.bizLocation.value.trim();
  const available = formFields.bizAvailable.value;

  if (!name || !description || !externalLink || !category || !theme || !location) {
    return setMessage(els.dashboardMessage, 'All fields are required, including location');
  }

  const editId = formFields.bizName.dataset.editId;

  try {
    // Use FormData for file uploads
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('externalLink', externalLink);
    formData.append('category', category);
    formData.append('theme', theme);
    formData.append('location', location);
    formData.append('available', available);

    // Add image if selected
    if (formFields.bizImage.files[0]) {
      formData.append('profileImage', formFields.bizImage.files[0]);
    }

    const headers = { 'Authorization': 'Bearer ' + state.token };
    // Don't set Content-Type for FormData - let browser set it with boundary

    if (editId) {
      const response = await fetch('/api/businesses/' + editId, {
        method: 'PUT',
        headers,
        body: formData
      });
      const res = await response.json();
      if (!response.ok) throw res;
      setMessage(els.dashboardMessage, 'Updated listing', false);
      delete formFields.bizName.dataset.editId;
    } else {
      const response = await fetch('/api/businesses', {
        method: 'POST',
        headers,
        body: formData
      });
      const res = await response.json();
      if (!response.ok) throw res;
      setMessage(els.dashboardMessage, 'Listing created', false);
    }

    formFields.bizName.value = '';
    formFields.bizDesc.value = '';
    formFields.bizLink.value = '';
    formFields.bizCategory.value = '';
    formFields.bizTheme.value = 'premium-dark';
    formFields.bizLocation.value = '';
    formFields.bizAvailable.value = 'true';
    clearImagePreviews();
    await loadOwnedBusinesses();
  } catch (err) {
    setMessage(els.dashboardMessage, err.error || 'Save failed');
  }
});

// Mobile optimizations
function initMobileOptimizations() {
  // Prevent zoom on input focus for iOS
  const inputs = document.querySelectorAll('input, textarea, select');
  inputs.forEach(input => {
    input.addEventListener('focus', () => {
      // Small delay to ensure focus has happened
      setTimeout(() => {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    });
  });

  // Handle mobile keyboard
  window.addEventListener('resize', () => {
    // If viewport height changes significantly, assume keyboard appeared/disappeared
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
  });

  // Set initial viewport height
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}

function init() {
  initMobileOptimizations();

  // Image preview event listeners
  formFields.profileImage.addEventListener('change', () => {
    previewImage(formFields.profileImage, formFields.imagePreview, formFields.previewImg, formFields.removeImage);
  });

  formFields.removeImage.addEventListener('click', () => {
    removeImage(formFields.profileImage, formFields.imagePreview);
  });

  formFields.bizImage.addEventListener('change', () => {
    previewImage(formFields.bizImage, formFields.bizImagePreview, formFields.bizPreviewImg, formFields.bizRemoveImage);
  });

  formFields.bizRemoveImage.addEventListener('click', () => {
    removeImage(formFields.bizImage, formFields.bizImagePreview);
  });

  showView('landing');
  setRole('business');
  setAuthMode(false);

  // Set default theme values
  formFields.theme.value = 'premium-dark';
  formFields.bizTheme.value = 'premium-dark';
}

init();