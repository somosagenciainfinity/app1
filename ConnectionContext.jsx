
import React, { createContext, useState, useCallback, useContext } from 'react';
import { ShopifyConnection } from "@/api/entities";
import { useNavigate } from "react-router-dom";

const makeGraphQLRequest = async (cleanStore, accessToken, query, variables = {}, retryCount = 0) => {
  const maxRetries = 3;
  const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/graphql.json`;
  const proxyUrl = `https://proxy-production-7ed5.up.railway.app/proxy?url=${encodeURIComponent(graphqlUrl)}`;
  
  try {
    console.log(`🔄 GraphQL Request (attempt ${retryCount + 1}):`, {
      store: cleanStore,
      url: graphqlUrl,
      hasToken: !!accessToken,
      variables: variables
    });

    const response = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ query, variables })
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      console.error('GraphQL Error Response:', {
        status: response.status,
        statusText: response.statusText,
        body: responseText
      });
      
      if (response.status === 525 || response.status === 526) {
        throw new Error(`SSL Error (${response.status}): Cannot establish secure connection to Shopify`);
      }
      
      throw new Error(`GraphQL request failed: ${response.status} - ${responseText}`);
    }
    
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse response:', responseText);
      throw new Error('Invalid JSON response from API');
    }
    
    if (result.errors) {
      console.error('GraphQL Errors:', result.errors);
      throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
    }
    
    return result;
  } catch (error) {
    console.error(`GraphQL request error (attempt ${retryCount + 1}):`, error.message);
    
    if (retryCount < maxRetries) {
      const delay = (retryCount + 1) * 2000;
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return makeGraphQLRequest(cleanStore, accessToken, query, variables, retryCount + 1);
    }
    
    throw error;
  }
};

const ConnectionContext = createContext(null);

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnection must be used within a ConnectionProvider');
  }
  return context;
}

export function ConnectionProvider({ children }) {
  const [connection, setConnection] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [productCount, setProductCount] = useState(0);
  const [connectionError, setConnectionError] = useState("");
  const navigate = useNavigate();

  const clearCache = useCallback(() => {
    localStorage.removeItem('shopify_all_products');
    localStorage.removeItem('shopify_all_collections');
    localStorage.removeItem('shopify_collection_map');
    if (window.allShopifyProducts) delete window.allShopifyProducts;
    if (window.allShopifyCollections) delete window.allShopifyCollections;
    if (window.productCollectionMap) delete window.productCollectionMap;
  }, []);

  const loadAllCollectionsComplete = useCallback(async (conn, cleanStore) => {
    const allCollections = [];
    let hasNextPage = true;
    let cursor = null;
    let batchCount = 0;

    while (hasNextPage) {
      try {
        batchCount++;
        
        const query = `
          query($cursor: String) {
            collections(first: 250, after: $cursor) {
              edges {
                node {
                  id
                  title
                  handle
                  description
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        `;

        const result = await makeGraphQLRequest(cleanStore, conn.access_token, query, { cursor });
        const collectionsData = result.data.collections;

        const processedCollections = collectionsData.edges.map(edge => ({
          id: parseInt(edge.node.id.split('/').pop()),
          title: edge.node.title,
          handle: edge.node.handle,
          description: edge.node.description || '',
          products_count: 0
        }));

        allCollections.push(...processedCollections);
        hasNextPage = collectionsData.pageInfo.hasNextPage;
        cursor = collectionsData.pageInfo.endCursor;

        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Erro no lote ${batchCount} de coleções:`, error);
        break;
      }
    }

    console.log(`✅ Todas as coleções carregadas: ${allCollections.length}`);
    return allCollections;
  }, []);

  const loadProductsWithCollectionsDirectly = useCallback(async (conn, cleanStore) => {
    const allProducts = [];
    let hasNextPage = true;
    let cursor = null;
    let batchCount = 0;
    let consecutiveErrors = 0;
    const maxConsecutiveErrors = 3;

    while (hasNextPage && consecutiveErrors < maxConsecutiveErrors) {
      try {
        batchCount++;
        setLoadingMessage(`🚀 ${allProducts.length} produtos carregados...`);

        const query = `
          query($cursor: String) {
            products(first: 200, after: $cursor) {
              edges {
                node {
                  id
                  title
                  handle
                  status
                  createdAt
                  updatedAt
                  productType
                  vendor
                  tags
                  bodyHtml
                  publishedAt
                  seo {
                    title
                    description
                  }
                  featuredImage {
                    url
                    altText
                    width
                    height
                  }
                  images(first: 10) {
                    edges {
                      node {
                        id
                        url
                        altText
                        width
                        height
                      }
                    }
                  }
                  collections(first: 50) {
                    edges {
                      node {
                        id
                        title
                        handle
                        description
                      }
                    }
                  }
                  options {
                    id
                    name
                    position
                    values
                  }
                  variants(first: 100) {
                    edges {
                      node {
                        id
                        title
                        price
                        compareAtPrice
                        inventoryQuantity
                        inventoryItem {
                          tracked
                        }
                        sku
                        barcode
                        taxable
                        selectedOptions {
                          name
                          value
                        }
                        image {
                          id
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        `;

        const result = await makeGraphQLRequest(cleanStore, conn.access_token, query, { cursor });
        const productsData = result.data.products;

        const processedProducts = productsData.edges.map(edge => {
          const product = edge.node;

          const productCollections = product.collections.edges.map(collectionEdge => {
            const collection = collectionEdge.node;
            return parseInt(collection.id.split('/').pop());
          });

          const featuredImage = product.featuredImage ? {
            id: product.featuredImage.id ? parseInt(product.featuredImage.id.split('/').pop()) : null,
            url: product.featuredImage.url,
            alt: product.featuredImage.altText || product.title,
            width: product.featuredImage.width || 0,
            height: product.featuredImage.height || 0
          } : null;

          const images = product.images.edges.map(imageEdge => ({
            id: parseInt(imageEdge.node.id.split('/').pop()),
            url: imageEdge.node.url,
            alt: imageEdge.node.altText || product.title,
            width: imageEdge.node.width || 0,
            height: imageEdge.node.height || 0
          }));

          const options = product.options.map((option, index) => ({
            id: parseInt(option.id.split('/').pop()),
            name: option.name,
            position: option.position || (index + 1),
            values: option.values || []
          }));

          const variants = product.variants.edges.map(variantEdge => {
            const variant = variantEdge.node;
            
            let option1 = null, option2 = null, option3 = null;
            
            if (variant.selectedOptions && variant.selectedOptions.length > 0) {
              variant.selectedOptions.forEach((selectedOption, index) => {
                if (index === 0) option1 = selectedOption.value;
                else if (index === 1) option2 = selectedOption.value;
                else if (index === 2) option3 = selectedOption.value;
              });
            }

            return {
              id: parseInt(variant.id.split('/').pop()),
              title: variant.title,
              price: variant.price,
              compare_at_price: variant.compareAtPrice,
              inventory_quantity: variant.inventoryQuantity || 0,
              inventory_management: variant.inventoryItem?.tracked ? "shopify" : null,
              inventory_policy: "deny",
              sku: variant.sku || '',
              barcode: variant.barcode || '',
              weight: 0,
              weight_unit: 'kg',
              requires_shipping: true,
              taxable: variant.taxable !== false,
              option1: option1,
              option2: option2,
              option3: option3,
              grams: 0,
              image_id: variant.image?.id ? parseInt(variant.image.id.split('/').pop()) : null,
              cost: null,
              fulfillment_service: "manual"
            };
          });

          const translateStatus = (status) => {
            switch (status.toUpperCase()) {
              case 'ACTIVE': return 'ATIVO';
              case 'DRAFT': return 'RASCUNHO';
              case 'ARCHIVED': return 'ARQUIVADO';
              default: return status;
            }
          };

          return {
            id: parseInt(product.id.split('/').pop()),
            title: product.title,
            handle: product.handle,
            status: translateStatus(product.status),
            status_original: product.status,
            created_at: product.createdAt,
            updated_at: product.updatedAt,
            published_at: product.publishedAt,
            product_type: product.productType || '',
            vendor: product.vendor || '',
            tags: product.tags || '',
            body_html: product.bodyHtml || '',
            seo_title: product.seo?.title || '',
            seo_description: product.seo?.description || '',
            collection_ids: productCollections,
            featured_image: featuredImage,
            images: images,
            options: options,
            variants: variants
          };
        });

        allProducts.push(...processedProducts);
        hasNextPage = productsData.pageInfo.hasNextPage;
        cursor = productsData.pageInfo.endCursor;

        consecutiveErrors = 0;

        const delay = Math.min(200 + (batchCount * 50), 1000);
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (error) {
        consecutiveErrors++;
        console.error(`Erro no lote ${batchCount} (tentativa ${consecutiveErrors}):`, error.message);
        
        if (consecutiveErrors < maxConsecutiveErrors) {
          const errorDelay = consecutiveErrors * 3000;
          setLoadingMessage(`⚠️ Erro no lote ${batchCount}, tentando novamente em ${errorDelay/1000}s...`);
          await new Promise(resolve => setTimeout(resolve, errorDelay));
        } else {
          console.error('Muitos erros consecutivos, parando carregamento de produtos');
          break;
        }
      }
    }
    
    return allProducts;
  }, [setLoadingMessage]);

  const loadAllDataRevolutionary = useCallback(async (conn) => {
    const cleanStore = conn.store_name.replace('.myshopify.com', '');
    
    try {
      setIsLoadingProducts(true);
      
      const allCollections = await loadAllCollectionsComplete(conn, cleanStore);
      const products = await loadProductsWithCollectionsDirectly(conn, cleanStore);

      const collectionProductCounts = {};
      products.forEach(product => {
        product.collection_ids.forEach(collectionId => {
          collectionProductCounts[collectionId] = (collectionProductCounts[collectionId] || 0) + 1;
        });
      });

      const finalCollections = allCollections.map(collection => ({
        ...collection,
        products_count: collectionProductCounts[collection.id] || 0
      }));

      const productCollectionMap = {};
      products.forEach(product => {
        if (product.collection_ids.length > 0) {
          productCollectionMap[product.id] = product.collection_ids;
        }
      });

      window.allShopifyProducts = products;
      window.allShopifyCollections = finalCollections;
      window.productCollectionMap = productCollectionMap;

      try {
        localStorage.setItem('shopify_all_products', JSON.stringify(products));
        localStorage.setItem('shopify_all_collections', JSON.stringify(finalCollections));
        localStorage.setItem('shopify_collection_map', JSON.stringify(productCollectionMap));
      } catch (e) {
        console.warn('Cache cheio, usando apenas memória:', e.message);
      }

      setProductCount(products.length);
      setLoadingMessage("");
      setIsLoadingProducts(false);
      
    } catch (error) {
      console.error('Erro no carregamento revolucionário:', error);
      setLoadingMessage(`Erro: ${error.message}`);
      setIsLoadingProducts(false);
    }
  }, [loadAllCollectionsComplete, loadProductsWithCollectionsDirectly]);

  const handleConnect = useCallback(async (formData, validateForm) => {
    if (!validateForm()) {
      return false;
    }

    setIsConnecting(true);
    setConnectionError("");
    
    const cleanStore = formData.store_name.replace('.myshopify.com', '').trim();
    const accessToken = formData.access_token.trim();
    
    const shopifyUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/shop.json`;
    const proxyUrl = `https://proxy-production-7ed5.up.railway.app/proxy?url=${encodeURIComponent(shopifyUrl)}`;
    
    try {
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'Infinity-Bulk-Manager/1.0'
        },
        signal: AbortSignal.timeout(20000)
      });

      const responseText = await response.text();

      if (!response.ok) {
        let errorDetails = "";
        try {
          const errorData = JSON.parse(responseText);
          if (errorData.errors) {
            errorDetails = typeof errorData.errors === 'string' 
              ? errorData.errors 
              : JSON.stringify(errorData.errors);
          } else {
            errorDetails = errorData.message || errorData.error || responseText;
          }
        } catch {
          errorDetails = responseText || "Resposta vazia da API";
        }

        let userMessage = "";
        switch (response.status) {
          case 401:
            userMessage = "❌ Token de acesso inválido ou expirado. Verifique:\n" +
                         "• Se o token está correto e completo\n" +
                         "• Se o app privado tem as permissões necessárias\n" +
                         "• Se o token não foi revogado ou expirou\n" +
                         "• Logs do Worker para mais detalhes";
            break;
          case 403:
            userMessage = "❌ Acesso negado. O token não tem permissões suficientes.";
            break;
          case 404:
            userMessage = "❌ Loja não encontrada. Verifique o nome da loja.";
            break;
          case 429:
            userMessage = "❌ Muitas tentativas. Aguarde alguns minutos e tente novamente.";
            break;
          default:
            userMessage = `❌ Erro ${response.status}: ${errorDetails}`;
        }

        setConnectionError(userMessage);
        throw new Error(`${response.status}: ${errorDetails}`);
      }

      const result = JSON.parse(responseText);

      if (!result.shop) {
        throw new Error("Resposta da API não contém informações da loja");
      }

      const existingConnections = await ShopifyConnection.list();
      for (const conn of existingConnections) {
        await ShopifyConnection.delete(conn.id);
      }
      
      clearCache();

      const newConnection = await ShopifyConnection.create({
        store_name: result.shop.domain,
        access_token: accessToken,
        store_info: result.shop,
        status: 'connected',
        last_sync: new Date().toISOString()
      });

      setConnection(newConnection);
      setConnectionError("");
      
      await loadAllDataRevolutionary(newConnection);
      return true;

    } catch (error) {
      console.error("💥 Erro completo na conexão:", error);
      if (!connectionError) {
        if (error.name === 'AbortError') {
          setConnectionError("❌ Timeout na conexão. Verifique sua internet e tente novamente.");
        } else if (error.message.includes('Failed to fetch')) {
          setConnectionError("❌ Erro de rede. Verifique sua conexão com a internet ou configurações do proxy.");
        } else {
          setConnectionError(error.message);
        }
      }
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, [clearCache, loadAllDataRevolutionary, connectionError]);

  const handleDisconnect = useCallback(async () => {
    if (connection) {
      await ShopifyConnection.delete(connection.id);
      setConnection(null);
      setProductCount(0);
      setIsLoadingProducts(false);
      setLoadingMessage("");
      setConnectionError("");
      clearCache();
      localStorage.removeItem('selectedProductIds');
      navigate('/');
    }
  }, [connection, clearCache, navigate]);

  const value = {
    connection,
    isConnecting,
    isLoadingProducts,
    loadingMessage,
    productCount,
    connectionError,
    setConnectionError,
    handleConnect,
    handleDisconnect,
  };

  return (
    <ConnectionContext.Provider value={value}>
      {children}
    </ConnectionContext.Provider>
  );
}
