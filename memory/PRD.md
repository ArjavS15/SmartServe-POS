# SmartServe POS - Product Requirements Document

## Original Problem Statement
Build a complete full-stack AI-powered Restaurant POS (Point of Sale) System named SmartServe with modern SaaS UI, real-time kitchen coordination, multi-payment support, and AI-powered insights.

## User Personas
1. **Restaurant Manager/Admin** - Manages tables, products, views reports
2. **Cashier/Staff** - Creates orders, processes payments
3. **Kitchen Staff** - Receives orders, updates preparation status
4. **Customer** - Views order status on customer display

## Core Requirements (Static)
- JWT-based authentication
- Table/Floor management
- Product catalog with categories
- Order creation and lifecycle management
- Kitchen Display System with real-time updates
- Multi-payment support (Cash, Card via Stripe, UPI QR)
- Analytics dashboard with charts
- AI-powered recommendations and insights
- WebSocket for real-time updates

## Tech Stack
- **Frontend:** React, Tailwind CSS, Framer Motion, Recharts
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **Real-time:** WebSockets
- **Payments:** Stripe Integration
- **AI:** OpenAI GPT-5.2 via Emergent Integration

---

## What's Been Implemented (2026-04-04)

### Authentication
- [x] JWT-based login/signup
- [x] Admin user auto-seeding
- [x] Protected routes
- [x] Cookie-based token storage

### Dashboard
- [x] Analytics cards (Revenue, Orders, Avg Order Value, Today's Orders)
- [x] Sales trend chart (7-day)
- [x] AI Prediction card with confidence level
- [x] Top Products chart
- [x] AI Insights panel

### Table Management
- [x] Floor View with 12 tables (grid layout)
- [x] Table status indicators (Free, Occupied, Reserved)
- [x] Add/Edit/Delete tables
- [x] Click to start order

### Order Management
- [x] Product grid with categories
- [x] Search products
- [x] Cart management (add/remove/quantity)
- [x] Order creation
- [x] Send to Kitchen functionality
- [x] Order status tracking

### Kitchen Display
- [x] Kanban-style columns (To Cook, Preparing, Completed)
- [x] Real-time order updates via polling
- [x] Order status progression buttons
- [x] WebSocket connection (with fallback)

### Payment System
- [x] Cash payment processing
- [x] Stripe card payment integration
- [x] UPI QR code generation
- [x] Payment confirmation flow

### Reports
- [x] Sales summary by period
- [x] Sales trend visualization
- [x] Peak hours analysis
- [x] Top products pie chart

### AI Features
- [x] Smart product recommendations
- [x] Sales prediction (moving average)
- [x] Business insights generation
- [x] Anomaly detection in sales patterns
- [x] Wait time prediction for orders
- [x] Customer recommendations based on popularity

---

## Prioritized Backlog

### P0 (Critical) - DONE
All P0 features implemented

### P1 (High Priority)
- [ ] Receipt printing functionality
- [ ] Order history export (PDF/Excel)
- [ ] Table reservation system
- [ ] Inventory tracking

### P2 (Medium Priority)
- [ ] Multi-restaurant support
- [ ] Staff shift management
- [ ] Discount/coupon system
- [ ] Loyalty program

### P3 (Nice to Have)
- [ ] Self-service ordering via QR
- [ ] Online ordering integration
- [ ] Advanced ML predictions

---

## Next Tasks
1. Add receipt printing
2. Implement table reservations
3. Add inventory management
4. Create staff management module

---

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

### Products
- GET /api/products
- GET /api/products/categories
- POST /api/products
- PUT /api/products/{id}
- DELETE /api/products/{id}

### Tables
- GET /api/tables
- POST /api/tables
- PUT /api/tables/{id}
- DELETE /api/tables/{id}

### Orders
- GET /api/orders
- GET /api/orders/{id}
- POST /api/orders
- PUT /api/orders/{id}/status
- POST /api/orders/{id}/items

### Kitchen
- GET /api/kitchen/orders
- PUT /api/kitchen/orders/{id}/status

### Payments
- POST /api/payments/process
- POST /api/payments/stripe/create-session
- GET /api/payments/stripe/status/{session_id}
- GET /api/payments/generate-qr/{order_id}

### Reports
- GET /api/reports/summary
- GET /api/reports/sales-trend
- GET /api/reports/top-products
- GET /api/reports/peak-hours

### AI
- GET /api/ai/recommendations/{order_id}
- GET /api/ai/insights
- GET /api/ai/predict-sales
- GET /api/ai/anomalies
- GET /api/ai/wait-time/{order_id}
- GET /api/ai/customer-recommendations
- GET /api/ai/todays-specials

### WebSocket
- WS /ws/kitchen
- WS /ws/customer

- [x] Anomaly detection

### AI Features
- [x] Smart product recommendations
- [x] Sales prediction (moving average)
- [x] Business insights generation
- [x] Anomaly detection in sales patterns

### Customer Display
- [x] Idle/Promotion Mode with featured specials
- [x] Discount badges on promotional items
- [x] Active Order Tracking Mode
- [x] 4-step progress tracker (Order Placed → In Queue → Preparing → Ready)
- [x] AI-powered wait time prediction
- [x] Kitchen transparency (orders ahead, status messages)
- [x] Smart product recommendations
- [x] Sound/Voice alerts when order ready
- [x] Feedback star rating prompt
- [x] Ready alert banner animation
- [x] Real-time WebSocket updates

### AI Features
- [x] Smart product recommendations
