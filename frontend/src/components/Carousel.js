import { Box } from '@mui/material';
import { useState, useEffect } from 'react';
import styles from './CarouselCard.module.css';

/**
 * CarouselCard Component
 * ----------------------
 * Displays a main image with a row of clickable thumbnail images beneath it.
 * Clicking a thumbnail updates the main displayed image.
 *
 * Props:
 *  - images (string[]): Array of image URLs for the carousel.
 *  - title (string): Title of the property/item, used for alt text accessibility.
 * @param root0
 * @param root0.images
 * @param root0.title
 */
export default function CarouselCard({ images = [], title = 'Item' }) {
  const [mainImage, setMainImage] = useState(images[0] || '');

  // Update main image when images prop changes
  useEffect(() => {
    if (images && images.length > 0) {
      setMainImage(images[0]);
    } else {
      setMainImage('');
    }
  }, [images]);

  return (
    <Box className={styles.root}>
      {/* Large Main Image */}
      {mainImage && (
        <Box
          component="img"
          src={mainImage}
          alt={`${title} main photo`}
          className={styles.mainImage}
        />
      )}

      {/* Thumbnails */}
      <Box className={styles.thumbs}>
        {images.map((src, index) => (
          <Box
            key={index}
            component="img"
            src={src}
            alt={`${title} thumbnail ${index + 1}`}
            onClick={() => setMainImage(src)}
            className={`${styles.thumb} ${mainImage === src ? styles.selected : ''}`}
          />
        ))}
      </Box>
    </Box>
  );
}
