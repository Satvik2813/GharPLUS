import { Festival } from "./types";

export const FESTIVALS: Festival[] = [
  {
    name: "Sankranti",
    month: 1,
    approxDay: 14,
    ingredients: ["Sesame seeds", "Jaggery", "Pongal rice", "Sugarcane", "Coconut"],
    extraBudget: 200
  },
  {
    name: "Ugadi",
    type: "lunar",
    ingredients: ["Raw mango", "Neem flowers", "Jaggery", "Tamarind", "Green chilli", "Banana"],
    extraBudget: 150
  },
  {
    name: "Varalakshmi Vratam",
    type: "lunar",
    ingredients: ["Marigold flowers", "Coconut", "Betel leaves", "Agarbatti", "Camphor", "Turmeric", "Kumkum", "Rice", "Dal", "Jaggery"],
    extraBudget: 250
  },
  {
    name: "Ganesh Chaturthi",
    month: 8,
    approxDay: 19,
    ingredients: ["Rice flour", "Coconut", "Jaggery", "Cardamom", "Modak mold", "Marigold", "Durva grass", "Incense"],
    extraBudget: 300
  },
  {
    name: "Navratri",
    type: "9-day",
    ingredients: ["Sabudana", "Kuttu flour", "Singhara flour", "Rock salt", "Banana", "Apple", "Milk", "Curd", "Potato", "Groundnuts"],
    extraBudget: 400
  },
  {
    name: "Diwali",
    type: "lunar",
    ingredients: ["Dry fruits", "Ghee", "Besan", "Maida", "Sugar", "Cardamom"],
    extraBudget: 500
  }
];

export const REGIONS = ["Telangana", "Andhra", "Tamil", "North Indian", "Other"];
export const DIET_TYPES = ["Vegetarian", "Non-Veg", "Eggetarian", "Jain", "Sattvic", "Vegan"];
export const ROLES = ["Dad", "Mom", "Son", "Daughter", "Grandpa", "Grandma"];
export const ACTIVITY_LEVELS = ["Sedentary", "Light", "Moderate", "Active", "Very Active"];
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
