import { useEffect, useCallback } from 'react';

const RAILWAY_URL = "https://shopify-production-8bcd.up.railway.app";

class ImageCacheService {
  constructor() {
    this.listeners = new Set();
    this.pendingUpdates = new Map();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(updates, options = {}) {
    this.listeners.forEach(callback => callback(updates, options));
  }

  async fetchUpdatedImages(productIds, connection) {
    try {
      const response = await fetch(`${RAILWAY_URL}/api/products/refresh-images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productIds: productIds,
          storeName: connection.store_name,
          accessToken: connection.access_token
        })
      });

      if (!response.ok) throw new Error('Failed to fetch updated images');
      
      const updatedProducts = await response.json();
      return updatedProducts;
    } catch (error) {
      console.error('Error fetching updated images:', error);
      return null;
    }
  }

  updateLocalCache(updatedProducts) {
    if (!window.allShopifyProducts || !updatedProducts) return;

    const updateMap = new Map(updatedProducts.map(p => [p.id, p]));
    
    // Atualizar window.allShopifyProducts
    window.allShopifyProducts = window.allShopifyProducts.map(product => {
      if (updateMap.has(product.id)) {
        const updated = updateMap.get(product.id);
        return {
          ...product,
          images: updated.images,
          featured_image: updated.featured_image
        };
      }
      return product;
    });

    // Atualizar localStorage
    try {
      localStorage.setItem('shopify_all_products', JSON.stringify(window.allShopifyProducts));
    } catch (e) {
      console.warn('Failed to update localStorage:', e);
    }

    // Notificar todos os componentes inscritos
    this.notifyListeners(updatedProducts);
  }

  async forceRefreshProductImages(productIds, connection) {
    try {
      // Buscar imagens atualizadas diretamente
      const updatedProducts = await this.fetchUpdatedImages(productIds, connection);
      
      if (updatedProducts) {
        this.updateLocalCache(updatedProducts);
        
        // Notificar com flag de força
        this.notifyListeners(updatedProducts, { forced: true });
      }
      
      return updatedProducts;
    } catch (error) {
      console.error('Error forcing refresh:', error);
      return null;
    }
  }

  async handleImageUpdate(taskId, connection) {
    // Buscar detalhes da tarefa para saber quais produtos foram afetados
    try {
      const response = await fetch(`${RAILWAY_URL}/task-status/${taskId}`);
      const taskData = await response.json();
      
      if (taskData.results && taskData.results.length > 0) {
        const affectedProductIds = [...new Set(taskData.results.map(r => r.product_id))];
        
        // Buscar imagens atualizadas
        const updatedProducts = await this.fetchUpdatedImages(affectedProductIds, connection);
        
        if (updatedProducts) {
          this.updateLocalCache(updatedProducts);
        }
      }
    } catch (error) {
      console.error('Error handling image update:', error);
    }
  }
}

// Singleton
export const imageCacheService = new ImageCacheService();

// Hook para usar o serviço
export const useImageCache = (onUpdate) => {
  useEffect(() => {
    if (onUpdate) {
      return imageCacheService.subscribe(onUpdate);
    }
  }, [onUpdate]);

  const refreshImages = useCallback(async (productIds, connection) => {
    const updated = await imageCacheService.fetchUpdatedImages(productIds, connection);
    if (updated) {
      imageCacheService.updateLocalCache(updated);
    }
  }, []);

  return { refreshImages };
};