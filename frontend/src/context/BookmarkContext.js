import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import ApiService from '../services/api';

// Create a context to store and share bookmark-related state across components
const BookmarkContext = createContext();

/**
 *
 * @param root0
 * @param root0.children
 */
export function BookmarkProvider({ children }) {
  // State for the list of bookmarked properties
  const [bookmarkedProperties, setBookmarkedProperties] = useState([]);
  // State to track loading status for bookmark operations
  const [loading, setLoading] = useState(true);

  /**
   * Fetches the user's saved/bookmarked properties from the API.
   * Refreshes the local state to match the server's saved properties.
   */
  const refreshBookmarks = useCallback(async () => {
    const token = localStorage.getItem('token'); // Check if user is authenticated
    if (!token) {
      // No token → user not logged in → reset bookmarks
      setBookmarkedProperties([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Get saved properties from API
      const res = await ApiService.getSavedProperties();
      let savedList = [];
      if (Array.isArray(res.data?.savedProperties)) {
        savedList = res.data.savedProperties;
      }
      const properties = savedList.map((p) => p.property || p);
      setBookmarkedProperties(properties);
    } catch {
      // If API call fails, reset bookmarks
      setBookmarkedProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * On mount:
   *  - Refresh bookmarks initially
   *  - Listen for changes in localStorage or authentication
   *    to keep bookmarks in sync across tabs/sessions
   */
  useEffect(() => {
    refreshBookmarks();

    const handleStorageChange = () => {
      refreshBookmarks();
    };

    const handleAuthChange = () => {
      refreshBookmarks();
    };

    // Listen for external changes (e.g., in other tabs)
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('authChange', handleAuthChange);

    // Cleanup event listeners on unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, [refreshBookmarks]);

  /**
   * Checks whether a specific property ID is currently bookmarked.
   */
  const isBookmarked = useCallback(
    (propertyId) => bookmarkedProperties.some((p) => p.id === propertyId),
    [bookmarkedProperties]
  );

  /**
   * Adds a property to bookmarks (both locally and on the server).
   * @param propertyObj
   */
  const addBookmark = async (propertyObj) => {
    try {
      setBookmarkedProperties((prev) => [...prev, propertyObj]);
      await ApiService.saveProperty(propertyObj.id);
      await refreshBookmarks();
    } catch {}
  };

  /**
   * Removes a property from bookmarks (both locally and on the server).
   * @param propertyId
   */
  const removeBookmark = async (propertyId) => {
    try {
      setBookmarkedProperties((prev) => prev.filter((p) => p.id !== propertyId));
      await ApiService.unsaveProperty(propertyId);
      await refreshBookmarks();
    } catch {}
  };

  // Provide bookmark data and actions to children components
  return (
    <BookmarkContext.Provider
      value={{
        bookmarkedProperties,
        isBookmarked,
        addBookmark,
        removeBookmark,
        refreshBookmarks,
        loading,
      }}
    >
      {children}
    </BookmarkContext.Provider>
  );
}

/**
 * Hook to consume the bookmark context in any component.
 */
export function useBookmarks() {
  return useContext(BookmarkContext);
}
