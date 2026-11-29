# CampusX Feature Screenshots

This document catalogs all feature screenshots for the CampusX project.

## Directory Structure

```
docs/screenshots/
├── 01-marketplace-grid.png          # Day 4: Marketplace grid
├── 02-wishlist-heart-pop.png        # Day 4: Wishlist heart animation
├── 03-notification-bell-dropdown.png # Day 7B: Notification bell
├── 04-product-detail.png            # Day 4: Product detail page
├── 05-login-google-signin.png       # Day 2/7B: Login with Google
├── 06-dashboard-animated-stats.png  # Day 4/7B: Dashboard animated counters
├── 07-dashboard-saved-wishlist.png  # Day 7B: Dashboard wishlist tab
├── 08-user-profile.png              # Day 3: User profile page
└── ui-2/                            # UI-2: Day 8 implementations
    ├── marketplace-light-1440px.png
    ├── marketplace-dark-390px.png
    ├── product-light-1440px.png
    ├── product-dark-390px.png
    ├── dashboard-light-1440px.png
    ├── dashboard-dark-390px.png
    ├── profile-light-1440px.png
    ├── profile-dark-390px.png
    ├── wishlist-light-1440px.png
    ├── wishlist-dark-390px.png
    ├── notifications-light-1440px.png
    ├── notifications-dark-390px.png
    ├── mylistings-light-1440px.png
    ├── mylistings-dark-390px.png
    ├── sell-light-1440px.png
    ├── sell-dark-390px.png
    ├── login-light-1440px.png
    └── login-dark-390px.png
```

## UI-2 Screenshots (Day 8)

### Marketplace Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Marketplace Light](ui-2/marketplace-light-1440px.png) | ![Marketplace Dark](ui-2/marketplace-dark-390px.png) |

**Features shown**: Hero banner with search bar, category icon tiles, Fresh recommendations grid, Flipkart-style filter sidebar, active filter chips, results count, sort dropdown

### Product Detail Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Product Light](ui-2/product-light-1440px.png) | ![Product Dark](ui-2/product-dark-390px.png) |

**Features shown**: Breadcrumbs, image gallery with thumbnails & lightbox, sticky buy box with wishlist button, seller card with ratings, safety tips box, similar items section

### Dashboard Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Dashboard Light](ui-2/dashboard-light-1440px.png) | ![Dashboard Dark](ui-2/dashboard-dark-390px.png) |

**Features shown**: Greeting header with avatar & VerifiedBadge, profile completeness bar, animated stat cards (active listings, sold, views, wishlist, notifications), tabs (Overview, My Listings, Wishlist, Notifications, Sales, Purchases, Offers, History) with URL state

### Profile Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Profile Light](ui-2/profile-light-1440px.png) | ![Profile Dark](ui-2/profile-dark-390px.png) |

**Features shown**: Two-column layout, avatar uploader, personal/academic info, verification status card with "Verify now" CTA, sign-in method (Google + Set password), security section with "Log out all devices"

### Wishlist Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Wishlist Light](ui-2/wishlist-light-1440px.png) | ![Wishlist Dark](ui-2/wishlist-dark-390px.png) |

**Features shown**: Available items grid, greyed out sold/reserved/expired items with status labels, remove buttons, heart toggle animation

### Notifications Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Notifications Light](ui-2/notifications-light-1440px.png) | ![Notifications Dark](ui-2/notifications-dark-390px.png) |

**Features shown**: All/Unread tabs with counts, type icons (LISTING_SOLD, OFFER_RECEIVED, MESSAGE, etc.), relative time, mark read/dismiss actions

### My Listings Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![My Listings Light](ui-2/mylistings-light-1440px.png) | ![My Listings Dark](ui-2/mylistings-dark-390px.png) |

**Features shown**: Table-like cards with thumbnail, status badge, price, views, actions menu (Edit, Publish, Reserve, Sold, Relist, Delete), status filter tabs, confirm delete modal

### Sell/Edit Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Sell Light](ui-2/sell-light-1440px.png) | ![Sell Dark](ui-2/sell-dark-390px.png) |

**Features shown**: Stepper form (Photos → Details → Price → Review), drag-drop image uploader, live preview card, inline validation, Save as Draft / Publish buttons, verification gate card for unverified users

### Login Page
| Light (1440px) | Dark (390px) |
|---|---|
| ![Login Light](ui-2/login-light-1440px.png) | ![Login Dark](ui-2/login-dark-390px.png) |

**Features shown**: Email/password form, Google Sign-In button, signup link, responsive design

## Capture Instructions

To capture these screenshots:

```bash
# 1. Start the application
docker-compose up -d --build

# 2. Run demo seed for realistic data
docker-compose exec server npm run seed:demo

# 3. Open in browser and capture at specified viewports:
#    - 1440px: Desktop
#    - 390px: Mobile (use Chrome DevTools device toolbar)
#    - Toggle light/dark theme via theme toggle in navbar

# 4. Key pages to capture:
#    - http://localhost:5173/marketplace
#    - http://localhost:5173/products/<id> (any product from marketplace)
#    - http://localhost:5173/dashboard (login required)
#    - http://localhost:5173/profile (login required)
#    - http://localhost:5173/wishlist (login required)
#    - http://localhost:5173/notifications (login required)
#    - http://localhost:5173/my-listings (login required)
#    - http://localhost:5173/sell (login required)
#    - http://localhost:5173/login
```

## Demo Credentials

After running `npm run seed:demo`, use these accounts:
- **Arjun Sharma**: `arjun.sharma@chitkara.edu.in` / `Demo@1234`
- **Priya Mehra**: `priya.mehra@chitkara.edu.in` / `Demo@1234`
- **Rohan Gupta**: `rohan.gupta@chitkara.edu.in` / `Demo@1234`

All demo users are verified students with realistic listings.