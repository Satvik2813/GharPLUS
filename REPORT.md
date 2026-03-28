# GharPlus (GharKart) - Professional Software Audit & Analysis Report

**Date:** March 27, 2026  
**Auditor:** Senior Software Architect & Product Analyst  
**Status:** Comprehensive Review  

---

## 1. App Overview
GharPlus (referred to as GharKart by the client) is an AI-powered "Family Kitchen OS" designed to streamline household management. It integrates meal planning, budgeting, pantry tracking, and grocery ordering into a single, cohesive mobile-first web application. The app leverages advanced AI (Gemini) for vision-based pantry scanning, voice-activated item addition, and personalized meal generation based on Indian regional cuisines and dietary restrictions.

---

## 2. Feature-wise Analysis

### Completed Features
*   **Authentication System:** Robust Google OAuth and Phone OTP integration via Supabase.
*   **AI Meal Planning:** Dynamic 7-day meal plan generation considering family size, budget, and fasting/non-veg restrictions.
*   **AI Nutritional Tracking:** Integrated calorie, macronutrient (protein, carbs, fat), and micronutrient estimation for all planned meals using Gemini.
*   **Pantry Management:** Manual addition, search, and deletion of items.
*   **AI Vision (Fridge Scan):** Ability to identify grocery items from images using Gemini Vision.
*   **AI Voice Input:** Natural language processing to extract grocery items from voice transcripts.
*   **Budget Tracking:** Visual representation of weekly budget usage.
*   **AI Assistant (Minani):** Real-time chat interface with Text-to-Speech (TTS) capabilities.
*   **Responsive UI:** High-quality dark-mode interface with smooth animations (Framer Motion).

### Partially Completed Features
*   **Family Management:** UI exists for family setup, but deep integration with shared sessions or multi-user editing is limited.
*   **Order Flow:** The "Order Now" functionality calculates costs but lacks integration with actual delivery APIs (e.g., Blinkit, Zepto, Swiggy Instamart).
*   **Data Persistence:** While Supabase is used for auth, many features (Pantry, Weekly Plan) rely on `localStorage`, which prevents cross-device synchronization.

### Missing Features
*   **Real-time Inventory Sync:** Automatic deduction of pantry items when a meal is "cooked."
*   **Payment Gateway:** Integration for actual grocery transactions.
*   **Advanced Analytics:** Monthly spending trends and nutritional breakdown reports.
*   **Offline Support:** Service worker integration for PWA capabilities.

---

## 3. Technical Architecture
*   **Frontend:** React 19 with TypeScript.
*   **Styling:** Tailwind CSS 4.0 for utility-first design.
*   **Animations:** Framer Motion (motion/react).
*   **Backend-as-a-Service:** Supabase (PostgreSQL + Auth).
*   **AI Engine:** Google Gemini API (gemini-3-flash-preview for logic/vision, gemini-2.5-flash-preview-tts for speech).
*   **State Management:** React Hooks (useState, useEffect) and LocalStorage.
*   **Routing:** React Router 7.

---

## 4. Database Schema (Current & Proposed)
Currently, the app uses Supabase Auth but lacks a fully defined relational schema in the code (relying on LocalStorage). 

**Proposed Schema (Supabase/PostgreSQL):**
*   **profiles:** `id (uuid), full_name, avatar_url, family_id (fk), budget_limit`
*   **families:** `id (uuid), name, region, dietary_preferences`
*   **pantry_items:** `id (uuid), family_id (fk), name, quantity, unit, category`
*   **weekly_plans:** `id (uuid), family_id (fk), start_date, plan_json (jsonb), total_cost`
*   **orders:** `id (uuid), family_id (fk), status, items (jsonb), total_amount`

---

## 5. Code Quality Review
*   **Strengths:** 
    *   Clean component separation (UI components vs. Screens).
    *   Strong typing with TypeScript interfaces for AI responses.
    *   Effective use of modern React patterns (Ref for file inputs, custom hooks).
*   **Weaknesses:**
    *   **Prop Drilling:** Some components might benefit from a Context API or State Management library (Zustand/Redux) as the app grows.
    *   **Hardcoded Values:** Some UI strings and constants are hardcoded in screens rather than a central `constants.ts`.
    *   **Error Handling:** While `sonner` is used for toasts, some AI calls lack granular retry logic or fallback states.

---

## 6. Performance Analysis
*   **Lighthouse Score (Estimated):** 85-90.
*   **Bottlenecks:** 
    *   AI response latency (Gemini calls can take 2-5 seconds).
    *   Image processing for Fridge Scan (Base64 encoding large images can be memory-intensive).
*   **Optimizations:**
    *   Implemented a 3s safety timeout for auth loading.
    *   Lazy loading of screens via React Router.

---

## 7. Security Analysis
*   **Authentication:** Securely handled by Supabase.
*   **API Keys:** `GEMINI_API_KEY` is correctly accessed via environment variables.
*   **Vulnerabilities:** 
    *   `localStorage` usage for sensitive data (budget/pantry) is vulnerable to XSS if a malicious script is injected.
    *   Lack of Row Level Security (RLS) documentation (assumed to be configured in Supabase dashboard, but not visible in frontend code).

---

## 8. Scalability Review
*   **Frontend:** Highly scalable due to component-based architecture.
*   **Backend:** Supabase/PostgreSQL can handle millions of rows.
*   **AI:** Gemini 3 Flash is cost-effective and fast for high-volume requests.
*   **Concern:** The current "one family per user" model might need to evolve into a "multiple members per family" shared state model.

---

## 9. Issues Identified
1.  **Data Silos:** LocalStorage usage means if a user clears their browser data, their entire pantry and meal plan are lost.
2.  **Discrepancy in Naming:** App is called "GharPlus" in code but "GharKart" in user requests.
3.  **No Loading States for AI:** Some buttons (like "Plan Week") need more explicit "AI is thinking" UI feedback beyond a simple toast.
4.  **Audio Context Errors:** TTS might fail on some browsers if user interaction hasn't occurred (standard browser policy).

---

## 10. Suggested Improvements
*   **UI/UX:**
    *   Add a "Cooking Mode" with step-by-step instructions.
    *   Implement a "Smart Shopping List" that auto-sorts by aisle (Vegetables, Dairy, etc.).
*   **Architecture:**
    *   Migrate all `localStorage` logic to Supabase tables.
    *   Use `React Query` (TanStack Query) for caching AI responses and managing server state.
*   **Features:**
    *   **Expiry Alerts:** Notify users when pantry items are about to expire.
    *   **Recipe Sharing:** Allow families to share their successful meal plans with others.

---

## 11. Roadmap

### Phase 1: Stability & Sync (High Priority - 1 Week)
1.  **Database Migration:** Move Pantry and Weekly Plan data to Supabase.
2.  **Shared Family State:** Enable multiple users to join the same "Family ID" and see real-time updates.
3.  **Error Boundary:** Implement a global error boundary for AI failures.

### Phase 2: Integration (Medium Priority - 2 Weeks)
1.  **Grocery API Integration:** Connect with a mock or real delivery partner API.
2.  **PWA Setup:** Add manifest and service worker for offline access and "Add to Home Screen."
3.  **Enhanced AI:** Use Gemini 1.5 Pro for more complex nutritional analysis.

### Phase 3: Polish & Launch (Low Priority - 1 Week)
1.  **Analytics Dashboard:** Implement monthly savings and health charts.
2.  **Onboarding Refinement:** Re-introduce a streamlined onboarding for new users.
3.  **Multi-language Support:** Add support for Hindi, Telugu, and other regional languages.

---
**Report Generated by:** AI Studio Build Agent  
**Role:** Senior Software Architect
