const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.resolve(__dirname, 'data.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return { users: [], businesses: [], sessions: {} };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function generateToken() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getBusinessSummary(business) {
  const reviews = Array.isArray(business.reviews) ? business.reviews : [];
  const reviewCount = reviews.length;
  const avgRating = reviewCount > 0
    ? Number((reviews.reduce((sum, item) => sum + (item.rating || 0), 0) / reviewCount).toFixed(1))
    : 0;

  return {
    id: business.id,
    ownerId: business.ownerId,
    name: business.name,
    description: business.description,
    externalLink: business.externalLink,
    category: business.category,
    theme: business.theme,
    profileImage: business.profileImage,
    location: business.location || 'Unknown',
    available: !!business.available,
    reviewCount,
    avgRating,
    reviews: reviews.slice(-3).map((r) => ({
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt
    }))
  };
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing token' });
  }

  const data = loadData();
  const session = data.sessions[token];
  if (!session) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  req.user = data.users.find((u) => u.id === session.userId);
  if (!req.user) {
    return res.status(401).json({ error: 'User not found' });
  }

  req.sessionToken = token;
  req.data = data;
  next();
}

function optionalAuthMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '').trim();
  req.data = loadData();
  req.user = null;

  if (!token) {
    return next();
  }

  const session = req.data.sessions[token];
  if (!session) {
    return next();
  }

  req.user = req.data.users.find((u) => u.id === session.userId) || null;
  next();
}

function adminMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  });
}

app.post('/api/signup', (req, res) => {
  const { email, password, role, businessName, description, externalLink, location, available, category, theme } = req.body;
  if (!email || !password || !role || !['business', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'email, password, role (business/admin) are required' });
  }

  const data = loadData();
  const existing = data.users.find((u) => u.email === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const user = {
    id: Date.now().toString(),
    email: email.toLowerCase(),
    password,
    role,
    createdAt: new Date().toISOString()
  };

  data.users.push(user);

  if (role === 'business' && businessName && description && externalLink) {
    const business = {
      id: Date.now().toString() + Math.floor(Math.random() * 9999),
      ownerId: user.id,
      name: businessName,
      description,
      externalLink,
      category: category || 'Other',
      theme: theme || 'premium-dark',
      location: location || '',
      available: available === 'true' || available === true,
      reviews: [],
      createdAt: new Date().toISOString()
    };
    data.businesses.push(business);
  }

  const token = generateToken();
  data.sessions[token] = { userId: user.id, role: user.role, createdAt: new Date().toISOString() };
  saveData(data);

  res.json({ message: 'Signup successful', token, role: user.role, userId: user.id });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const data = loadData();
  const user = data.users.find((u) => u.email === email.toLowerCase() && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (user.role === 'audience') {
    return res.status(403).json({ error: 'Audience users cannot log in. Only business owners and admins may sign in.' });
  }

  const token = generateToken();
  data.sessions[token] = { userId: user.id, role: user.role, createdAt: new Date().toISOString() };
  saveData(data);

  res.json({ token, role: user.role, userId: user.id });
});

app.get('/api/me', authMiddleware, (req, res) => {
  const { id, email, role } = req.user;
  res.json({ id, email, role });
});

app.get('/api/businesses', (req, res) => {
  const data = loadData();
  const businesses = data.businesses.map((b) => {
    const reviews = Array.isArray(b.reviews) ? b.reviews : [];
    const reviewCount = reviews.length;
    const avgRating = reviewCount > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount : 0;
    return {
      id: b.id,
      name: b.name,
      description: b.description,
      externalLink: b.externalLink,
      category: b.category,
      theme: b.theme,
      ownerId: b.ownerId,
      profileImage: b.profileImage,
      location: b.location || 'Unknown',
      available: !!b.available,
      reviewCount,
      avgRating: Number(avgRating.toFixed(1)),
      reviews: reviews.slice(-3).reverse().map((review) => ({
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt
      }))
    };
  });
  res.json(businesses);
});

app.post('/api/businesses', authMiddleware, upload.single('profileImage'), (req, res) => {
  if (req.user.role !== 'business') {
    return res.status(403).json({ error: 'Only business users can create listings' });
  }

  const { name, description, externalLink, category, theme, location, available } = req.body;
  if (!name || !description || !externalLink || !category || !theme) {
    return res.status(400).json({ error: 'name, description, externalLink, category, theme required' });
  }

  const business = {
    id: Date.now().toString() + Math.floor(Math.random() * 9999),
    ownerId: req.user.id,
    name,
    description,
    externalLink,
    category,
    theme,
    profileImage: req.file ? `/uploads/${req.file.filename}` : null,
    location: (location || '').trim(),
    available: available === 'true' || available === true,
    reviews: [],
    createdAt: new Date().toISOString()
  };

  req.data.businesses.push(business);
  saveData(req.data);

  res.json({ message: 'Business created', business });
});

app.put('/api/businesses/:id', authMiddleware, upload.single('profileImage'), (req, res) => {
  if (req.user.role !== 'business') {
    return res.status(403).json({ error: 'Only business users can update listings' });
  }

  const business = req.data.businesses.find((b) => b.id === req.params.id);
  if (!business) {
    return res.status(404).json({ error: 'Business not found' });
  }

  if (business.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }

  const { name, description, externalLink, category, theme, location, available } = req.body;
  if (name) business.name = name;
  if (description) business.description = description;
  if (externalLink) business.externalLink = externalLink;
  if (category) business.category = category;
  if (theme) business.theme = theme;
  if (location !== undefined) business.location = location.trim();
  if (available !== undefined) business.available = available === 'true' || available === true;

  // Handle new image upload
  if (req.file) {
    // Delete old image if it exists
    if (business.profileImage) {
      const oldImagePath = path.join(__dirname, business.profileImage);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }
    business.profileImage = `/uploads/${req.file.filename}`;
  }

  saveData(req.data);
  res.json({ message: 'Business updated', business });
});

app.post('/api/businesses/:id/reviews', optionalAuthMiddleware, (req, res) => {
  if (req.user && (req.user.role === 'business' || req.user.role === 'admin')) {
    return res.status(403).json({ error: 'Only audience visitors may submit reviews' });
  }

  const business = req.data.businesses.find((b) => b.id === req.params.id);
  if (!business) {
    return res.status(404).json({ error: 'Business not found' });
  }

  const rating = Number(req.body.rating);
  const comment = (req.body.comment || '').trim();

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be a number between 1 and 5' });
  }

  if (!comment) {
    return res.status(400).json({ error: 'Please include a review comment' });
  }

  business.reviews = Array.isArray(business.reviews) ? business.reviews : [];
  const reviewerId = req.user ? req.user.id : null;
  const reviewerEmail = req.user ? req.user.email : 'Guest';
  const existingReview = reviewerId ? business.reviews.find((r) => r.reviewerId === reviewerId) : null;

  if (existingReview) {
    existingReview.rating = rating;
    existingReview.comment = comment;
    existingReview.updatedAt = new Date().toISOString();
  } else {
    business.reviews.push({
      id: Date.now().toString() + Math.floor(Math.random() * 9999),
      reviewerId,
      reviewerEmail,
      rating,
      comment,
      createdAt: new Date().toISOString()
    });
  }

  saveData(req.data);
  const reviews = Array.isArray(business.reviews) ? business.reviews : [];
  const reviewCount = reviews.length;
  const avgRating = reviewCount > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount : 0;

  res.json({ message: 'Review submitted', reviewCount, avgRating: Number(avgRating.toFixed(1)) });
});

app.delete('/api/businesses/:id', authMiddleware, (req, res) => {
  if (req.user.role !== 'business') {
    return res.status(403).json({ error: 'Only business users can delete listings' });
  }

  const index = req.data.businesses.findIndex((b) => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Business not found' });
  }

  const business = req.data.businesses[index];
  if (business.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }

  // Delete associated image file
  if (business.profileImage) {
    const imagePath = path.join(__dirname, business.profileImage);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
  }

  req.data.businesses.splice(index, 1);
  saveData(req.data);
  res.json({ message: 'Business deleted' });
});

app.get('/api/stats', adminMiddleware, (req, res) => {
  const data = loadData();
  const totalUsers = data.users.length;
  const totalBusinesses = data.businesses.length;
  const businessUsers = data.users.filter(u => u.role === 'business').length;
  const audienceUsers = data.users.filter(u => u.role === 'audience').length;

  res.json({
    totalUsers,
    totalBusinesses,
    businessUsers,
    audienceUsers
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
