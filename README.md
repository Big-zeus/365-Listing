# Business Listing Web App

A minimal full stack web app to browse businesses or list your own business profile.

## Core features

- Audience and Business user roles
- Signup/login with role tracking
- Business profile creation + management for business users
- Browse all business listings with external links
- **Profile picture upload** for business listings (optional)
- **Business categories** for better organization
- **Search and filter** businesses by category

## Run (Node.js required)

1. `cd ide`
2. `npm install`
3. `npm start`
4. Open `http://localhost:3000`

## User Roles

The app supports three user roles:
- **Audience**: Can browse and view business listings
- **Business**: Can create and manage their own business listings
- **Admin**: Can access statistics and monitor platform usage

## API endpoints

- `POST /api/signup`
- `POST /api/login`
- `GET /api/businesses`
- `POST /api/businesses` (business only) - supports profile image upload
- `PUT /api/businesses/:id` (business owner only) - supports profile image update
- `DELETE /api/businesses/:id` (business owner only) - cleans up images
- `GET /api/stats` - returns user and business statistics (admin only)

## File Uploads

- Profile images are stored in `uploads/` directory
- Supported formats: JPEG, PNG, GIF, WebP
- Max file size: 5MB
- Images are served at `/uploads/filename.ext`

## Business Categories

Businesses can be categorized into:
- Retail
- Fashion
- Food & Beverage
- Automobiles
- Services
- Technology
- Healthcare
- Health and Fitness
- Education
- Entertainment
- Other

Audience users can filter businesses by category using the search functionality.

## Business Themes

Businesses can choose from 4 beautiful themes for their cards:

1. **Premium Dark** - Sleek, luxury, high-end business (black background, orange accents)
2. **Clean Blue** - Professional, trustworthy, corporate-friendly (white background, blue accents)
3. **Fresh Green** - Growth, sustainability, eco/business-friendly (light gray background, green accents)
4. **Dark Premium Blue** - Exclusive, modern, tech-oriented (dark blue background, blue accents)

## Business Themes

Businesses can choose from 4 beautiful themes for their cards:

1. **Premium Dark** - Sleek, luxury, high-end business (black background, orange accents)
2. **Clean Blue** - Professional, trustworthy, corporate-friendly (white background, blue accents)
3. **Fresh Green** - Growth, sustainability, eco/business-friendly (light gray background, green accents)
4. **Dark Premium Blue** - Exclusive, modern, tech-oriented (dark blue background, blue accents)
