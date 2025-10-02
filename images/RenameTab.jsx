import React, { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FileType, Save, Wand2, Info, CheckCircle, HelpCircle, Lightbulb, Loader2, X, Check, Trash2, CalendarIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ScheduleModal from "../common/ScheduleModal";
import { imageCacheService } from '@/components/common/ImageCacheManager';
import { wsService } from '@/components/common/WebSocketService';

const RAILWAY_URL = "https://shopify-production-8bcd.up.railway.app";
const PROXY_URL = "https://proxy-production-7ed5.up.railway.app";

const RenameProgressModal = ({ operation, isOpen, onClose, onCancel }) => {
  if (!isOpen || !operation) return null;

  const progress = operation.progress || {};
  const processed = Number(progress.processed) || 0;
  const total = Number(progress.total) || 0;
  const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {operation.status === "completed" ? (
              <Check className="w-6 h-6 text-green-400" />
            ) : (
              <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
            )}
            Renomeando Arquivos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {progress.processed || 0} de {progress.total || 0} processadas
              </span>
              <span className="text-2xl font-bold text-white">{percentage}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div className="bg-emerald-500 h-3 rounded-full transition-all" style={{ width: `${percentage}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{progress.successful || 0}</div>
              <div className="text-xs text-gray-400">Renomeados</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">{progress.failed || 0}</div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-gray-400">{progress.unchanged || 0}</div>
              <div className="text-xs text-gray-400">Inalterados</div>
            </div>
          </div>

          {operation.status === "completed" && (
            <div className="p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <p className="text-green-300 font-medium">✅ Renomeação concluída com sucesso!</p>
              <p className="text-green-200 text-sm mt-1">Todas as alterações foram sincronizadas com sua loja Shopify.</p>
            </div>
          )}

          <div className="flex justify-end gap-3">
            {operation.status === 'processing' && (
              <Button
                variant="outline"
                onClick={onCancel}
                className="border-gray-400 bg-white text-gray-900 hover:bg-red-600 hover:text-white hover:border-red-500"
              >
                Cancelar
              </Button>
            )}
            <Button onClick={onClose} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {operation.status === "completed" || operation.status === "cancelled" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function RenameTab({ images: initialImages = [], connection = {}, onImageUpdate, onOperationComplete, allProducts, scope = 'selected' }) {
  const [renameTemplate, setRenameTemplate] = useState("{{ product.title }}-{{ image.position }}");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [currentOperation, setCurrentOperation] = useState(null);
  const progressIntervalRef = useRef(null);
  const operationCancelled = useRef(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [localImages, setLocalImages] = useState([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const navigate = useNavigate();

  // Função auxiliar para fazer requisições GraphQL
  const makeGraphQLRequest = useCallback(async (cleanStore, accessToken, query, variables = {}, retryCount = 0) => {
    const maxRetries = 3;
    const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/graphql.json`;
    const proxyUrl = `${PROXY_URL}/proxy?url=${encodeURIComponent(graphqlUrl)}`;
    
    try {
      console.log(`🔄 GraphQL Request (attempt ${retryCount + 1}):`, {
        store: cleanStore,
        url: graphqlUrl,
        hasToken: !!accessToken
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
  }, []); // makeGraphQLRequest does not depend on any component state or props, so it can be memoized once.

  // Função para reconstruir URLs originais
  const reconstructOriginalImageUrls = useCallback((images) => {
    return images.map(image => {
      let originalUrl = image.url || image.src;
      if (originalUrl) {
        originalUrl = originalUrl.replace(/_\d+x\d*\./g, '.');
        originalUrl = originalUrl.replace(/_\d+x\./g, '.');
        originalUrl = originalUrl.replace(/_x\d+\./g, '.');
        originalUrl = originalUrl.replace(/_crop_[^.]*\./g, '.');
        originalUrl = originalUrl.replace(/_thumb\./g, '.');
        
        return {
          ...image,
          url: originalUrl,
          src: originalUrl,
          originalUrl: originalUrl,
          reconstructedUrl: originalUrl
        };
      }
      return image;
    });
  }, []); // reconstructOriginalImageUrls does not depend on any component state or props.

  // Buscar produtos sempre via GraphQL, independente do escopo
  useEffect(() => {
    const fetchProducts = async () => {
      if (!connection || !connection.store_name || !connection.access_token) {
        setLocalImages(initialImages);
        return;
      }

      setIsLoadingImages(true);
      const cleanStore = connection.store_name.replace('.myshopify.com', '');
      
      try {
        console.log(`🔍 Buscando produtos da loja via GraphQL (escopo: ${scope})...`);
        
        const allImages = [];
        let hasNextPage = true;
        let cursor = null;
        let batchCount = 0;

        let productIdsToFetch = null;
        
        if (scope === 'selected' && initialImages.length > 0) {
          productIdsToFetch = [...new Set(initialImages.map(img => img.product_id))];
          console.log(`📦 Buscando ${productIdsToFetch.length} produtos específicos`);
        } else if (scope === 'collection' && initialImages.length > 0) {
          productIdsToFetch = [...new Set(initialImages.map(img => img.product_id))];
          console.log(`📦 Buscando ${productIdsToFetch.length} produtos da coleção`);
        } else {
          console.log('📦 Buscando TODOS os produtos da loja');
        }

        while (hasNextPage) {
          batchCount++;
          
          const query = `
            query($cursor: String) {
              products(first: 200, after: $cursor) {
                edges {
                  node {
                    id
                    title
                    handle
                    vendor
                    productType
                    tags
                    images(first: 10) {
                      edges {
                        node {
                          id
                          url
                          originalSrc
                          src
                          altText
                          width
                          height
                        }
                      }
                    }
                    variants(first: 100) {
                      edges {
                        node {
                          id
                          image {
                            id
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

          const result = await makeGraphQLRequest(cleanStore, connection.access_token, query, { cursor });
          const productsData = result.data.products;

          productsData.edges.forEach(edge => {
            const product = edge.node;
            const productId = parseInt(product.id.split('/').pop());
            
            if (productIdsToFetch && !productIdsToFetch.includes(productId)) {
              return;
            }

            const variantImageMap = {};
            product.variants.edges.forEach(variantEdge => {
              const variant = variantEdge.node;
              if (variant.image?.id) {
                const imageId = parseInt(variant.image.id.split('/').pop());
                if (!variantImageMap[imageId]) {
                  variantImageMap[imageId] = [];
                }
                variantImageMap[imageId].push(parseInt(variant.id.split('/').pop()));
              }
            });

            const rawImages = product.images.edges.map((imageEdge, index) => {
              const imageId = parseInt(imageEdge.node.id.split('/').pop());
              
              return {
                id: imageId,
                url: imageEdge.node.originalSrc || imageEdge.node.src || imageEdge.node.url,
                src: imageEdge.node.originalSrc || imageEdge.node.src || imageEdge.node.url,
                alt: imageEdge.node.altText || '',
                width: imageEdge.node.width || 0,
                height: imageEdge.node.height || 0,
                product_id: productId,
                product_title: product.title,
                product_handle: product.handle,
                product_vendor: product.vendor || '',
                product_type: product.productType || '',
                product_tags: product.tags ? product.tags.join(', ') : '',
                position: index + 1,
                dimensions: {
                  width: imageEdge.node.width || 0,
                  height: imageEdge.node.height || 0
                },
                variant_ids: variantImageMap[imageId] || []
              };
            });

            const images = reconstructOriginalImageUrls(rawImages);
            allImages.push(...images);
          });

          hasNextPage = productsData.pageInfo.hasNextPage;
          cursor = productsData.pageInfo.endCursor;

          if (productIdsToFetch && allImages.length >= initialImages.length) {
            hasNextPage = false;
          }

          if (hasNextPage) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }

        console.log(`✅ Total de imagens carregadas via GraphQL: ${allImages.length}`);
        setLocalImages(allImages);
        
      } catch (error) {
        console.error('Erro ao buscar produtos via GraphQL:', error);
        
        if (window.allShopifyProducts && window.allShopifyProducts.length > 0) {
          console.log('📦 Usando fallback window.allShopifyProducts');
          const fallbackImages = [];
          
          let productsToUse = window.allShopifyProducts;
          
          if (scope === 'selected' && initialImages.length > 0) {
            const productIds = [...new Set(initialImages.map(img => img.product_id))];
            productsToUse = window.allShopifyProducts.filter(p => productIds.includes(p.id));
          } else if (scope === 'collection' && initialImages.length > 0) {
            const productIds = [...new Set(initialImages.map(img => img.product_id))];
            productsToUse = window.allShopifyProducts.filter(p => productIds.includes(p.id));
          }
          
          productsToUse.forEach(product => {
            if (product.images && Array.isArray(product.images)) {
              product.images.forEach((image, index) => {
                fallbackImages.push({
                  id: image.id,
                  url: image.url || image.src,
                  src: image.src || image.url,
                  product_id: product.id,
                  product_title: product.title,
                  product_handle: product.handle,
                  product_vendor: product.vendor || '',
                  product_type: product.product_type || '',
                  product_tags: product.tags || '',
                  position: image.position || (index + 1),
                  dimensions: {
                    width: image.width || 0,
                    height: image.height || 0
                  },
                  alt: image.alt || '',
                  variant_ids: image.variant_ids || []
                });
              });
            }
          });
          
          setLocalImages(fallbackImages);
          console.log('✅ Imagens carregadas do fallback:', fallbackImages.length);
        } else {
          setLocalImages(initialImages);
        }
      } finally {
        setIsLoadingImages(false);
      }
    };

    fetchProducts();
  }, [connection, scope, initialImages, makeGraphQLRequest, reconstructOriginalImageUrls]); // Added initialImages, makeGraphQLRequest, reconstructOriginalImageUrls to dependencies

  // Usar localImages em vez de initialImages
  const safeImages = localImages || [];

  // Conectar WebSocket quando o componente montar
  useEffect(() => {
    if (connection && connection.store_name && connection.access_token) {
      wsService.connect();
      
      const unsubscribe = wsService.subscribe((data) => {
        if (data.type === 'image_update' && data.task_type === 'rename') {
          console.log('🔔 WebSocket: Renomeação de imagens notificada', data);
          
          if (onOperationComplete && data.product_ids) {
            onOperationComplete(data.product_ids);
          }
        }
      });
      
      return () => {
        unsubscribe();
      };
    }
  }, [connection, onOperationComplete]);

  // Função auxiliar para extrair o nome real do arquivo da URL
  const extractFilenameFromUrl = useCallback((url) => {
    if (!url) return null;
    
    try {
      const cleanUrl = url.split('?')[0].split('#')[0];
      const parts = cleanUrl.split('/');
      const filename = parts[parts.length - 1];
      
      if (!filename || !filename.includes('.')) {
        return null;
      }
      
      return filename;
    } catch (error) {
      console.error('Erro ao extrair nome do arquivo:', error);
      return null;
    }
  }, []);

  // Função auxiliar para obter a extensão do arquivo
  const getFileExtension = useCallback((url) => {
    if (!url) return '.jpg';
    
    const filename = extractFilenameFromUrl(url);
    if (!filename) return '.jpg';
    
    const lastDot = filename.lastIndexOf('.');
    if (lastDot === -1) return '.jpg';
    
    return filename.substring(lastDot).toLowerCase();
  }, [extractFilenameFromUrl]);

  // Função auxiliar para obter o nome base do arquivo (sem extensão)
  const getBaseFilename = useCallback((image) => {
    const url = image.src || image.url || image.image?.src || '';
    const extractedFilename = extractFilenameFromUrl(url);
    
    if (extractedFilename) {
      const lastDot = extractedFilename.lastIndexOf('.');
      if (lastDot !== -1) {
        return extractedFilename.substring(0, lastDot);
      }
      return extractedFilename;
    }
    
    if (image.filename) {
      const lastDot = image.filename.lastIndexOf('.');
      if (lastDot !== -1) {
        return image.filename.substring(0, lastDot);
      }
      return image.filename;
    }
    
    return `imagem-${image.id}`;
  }, [extractFilenameFromUrl]);

  // Função para garantir que os produtos estejam carregados
  const ensureProductsAreLoaded = useCallback(() => {
    if (window.allShopifyProducts && window.allShopifyProducts.length > 0) return window.allShopifyProducts;
    try {
      const cachedProducts = localStorage.getItem('shopify_all_products');
      if (cachedProducts) {
        const products = JSON.parse(cachedProducts);
        window.allShopifyProducts = products;
        return products;
      }
    } catch (error) { 
      console.error('Erro ao carregar do cache:', error); 
    }
    if (allProducts && allProducts.length > 0) return allProducts;
    return [];
  }, [allProducts]);

  // Função para encontrar dados da variante (similar ao AltTextSEOTab)
  const findVariantData = useCallback((image, product) => {
    const emptyResult = { name1: '', name2: '', name3: '', value1: '', value2: '', value3: '' };
    if (!product || !image || !product.variants || product.variants.length === 0 || !product.options || product.options.length === 0) return emptyResult;
    
    let targetVariant = null;
    if (image.variant_associations && image.variant_associations.length > 0) {
      const associatedVariantObject = image.variant_associations.find(v => v.image_id === image.id);
      if (associatedVariantObject) targetVariant = associatedVariantObject;
    }
    if (!targetVariant && image.variant_ids && image.variant_ids.length > 0) {
      targetVariant = product.variants.find(v => v.id === image.variant_ids[0]);
    }
    if (!targetVariant) targetVariant = product.variants[0];
    if (!targetVariant) return emptyResult;
    
    return {
      name1: product.options[0]?.name || '', 
      name2: product.options[1]?.name || '', 
      name3: product.options[2]?.name || '',
      value1: targetVariant.option1 || '', 
      value2: targetVariant.option2 || '', 
      value3: targetVariant.option3 || ''
    };
  }, []);

  const availableVariables = [
    { key: "{{ product.title }}", description: "Título do produto", example: "Camiseta Básica" },
    { key: "{{ product.handle }}", description: "Handle do produto", example: "camiseta-basica" },
    { key: "{{ product.vendor }}", description: "Marca/Fornecedor", example: "Minha Marca" },
    { key: "{{ product.type }}", description: "Tipo do produto", example: "Roupas" },
    { key: "{{ variant.name1 }}", description: "Nome da 1ª variante", example: "Cor" },
    { key: "{{ variant.name2 }}", description: "Nome da 2ª variante", example: "Tamanho" },
    { key: "{{ variant.name3 }}", description: "Nome da 3ª variante", example: "Material" },
    { key: "{{ variant.value1 }}", description: "Valor da 1ª variante", example: "Azul" },
    { key: "{{ variant.value2 }}", description: "Valor da 2ª variante", example: "P" },
    { key: "{{ variant.value3 }}", description: "Valor da 3ª variante", example: "Algodão" },
    { key: "{{ image.position }}", description: "Posição da imagem", example: "1" }
  ];

  const generatePreview = useCallback((image) => {
    const completeProducts = ensureProductsAreLoaded();
    const product = completeProducts.find(p => p.id === image.product_id);
    let preview = renameTemplate;
    
    const productTitle = product?.title || image.product_title || "";
    const productHandle = product?.handle || image.product_handle || "";
    const productVendor = product?.vendor || image.product_vendor || "";
    const productType = product?.product_type || product?.type || image.product_type || "";
    const imagePosition = (image.position || 1).toString();
    
    const variantData = findVariantData(image, product);
    
    preview = preview.replace(/\{\{\s*product\.title\s*\}\}/g, productTitle);
    preview = preview.replace(/\{\{\s*product\.handle\s*\}\}/g, productHandle);
    preview = preview.replace(/\{\{\s*product\.vendor\s*\}\}/g, productVendor);
    preview = preview.replace(/\{\{\s*product\.type\s*\}\}/g, productType);
    preview = preview.replace(/\{\{\s*image\.position\s*\}\}/g, imagePosition);
    
    preview = preview.replace(/\{\{\s*variant\.name1\s*\}\}/g, variantData.name1);
    preview = preview.replace(/\{\{\s*variant\.name2\s*\}\}/g, variantData.name2);
    preview = preview.replace(/\{\{\s*variant\.name3\s*\}\}/g, variantData.name3);
    preview = preview.replace(/\{\{\s*variant\.value1\s*\}\}/g, variantData.value1);
    preview = preview.replace(/\{\{\s*variant\.value2\s*\}\}/g, variantData.value2);
    preview = preview.replace(/\{\{\s*variant\.value3\s*\}\}/g, variantData.value3);

    return preview.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-]/g, '').replace(/--+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  }, [renameTemplate, ensureProductsAreLoaded, findVariantData]);

  // Função para monitorar o progresso da tarefa
  const monitorTaskProgress = useCallback(async (taskId) => {
    progressIntervalRef.current = setInterval(async () => {
      try {
        const response = await fetch(`${RAILWAY_URL}/task-status/${taskId}`);
        if (!response.ok) {
          console.error('Erro ao buscar status:', response.status);
          return;
        }

        const data = await response.json();
        if (data.status === 'not_found') {
          clearInterval(progressIntervalRef.current);
          setShowProgressModal(false);
          return;
        }

        setCurrentOperation({
          id: taskId,
          type: "Renomeação de Arquivos",
          status: data.status,
          progress: data.progress
        });

        if (data.status === 'completed' || data.status === 'cancelled' || data.status === 'failed' || data.status === 'completed_with_errors') {
          clearInterval(progressIntervalRef.current);
          
          // REMOVIDO: Refresh automático da página
          if (data.status === 'completed' || data.status === 'completed_with_errors') {
            await imageCacheService.handleImageUpdate(taskId, connection);
            
            if (onOperationComplete && data.results) {
              const affectedProductIds = [...new Set(data.results.map(r => r.product_id))];
              onOperationComplete(affectedProductIds);
            }
          }
          
          if (data.results && onImageUpdate) {
            data.results.forEach(result => {
              if (result.status === 'success' && result.updated_image) {
                onImageUpdate(result.image_id, result.updated_image);
              }
            });
          }
          
          setIsProcessing(false);
        }
      } catch (error) {
        console.error('Erro ao monitorar progresso:', error);
      }
    }, 1000);
  }, [connection, onOperationComplete, onImageUpdate]);

  const handleApplyRename = useCallback(async () => {
    console.log('=== INICIANDO RENOMEAÇÃO DIRETA (SEM ATTACHMENT) ===');
    console.log('Template:', renameTemplate);
    console.log('Número de imagens:', safeImages.length);

    if (safeImages.length === 0) {
      return;
    }

    if (!connection || !connection.store_name || !connection.access_token) {
      console.error('Conexão inválida:', connection);
      return;
    }

    operationCancelled.current = false;
    setIsProcessing(true);
    
    const taskId = `rename_${Date.now()}`;
    setCurrentTaskId(taskId);

    try {
      console.log('🚀 Preparando imagens para envio...');
      
      const completeProducts = ensureProductsAreLoaded();
      
      const imagesForProcessing = safeImages.map(image => {
        const product = completeProducts.find(p => p.id === image.product_id);
        const variantData = findVariantData(image, product);
        const imageUrl = image.src || image.url || image.image?.src || '';
        
        console.log(`📸 Imagem ${image.id}: ${imageUrl.substring(0, 100)}...`);
        
        return {
          id: image.id,
          product_id: image.product_id,
          product_title: product?.title || image.product_title || '',
          product_handle: product?.handle || image.product_handle || '',
          product_vendor: product?.vendor || image.product_vendor || '',
          product_type: product?.product_type || product?.type || image.product_type || '',
          position: image.position || 1,
          alt: image.alt || '',
          filename: image.filename || '',
          src: imageUrl,
          url: imageUrl,
          variant_ids: image.variant_ids || [],
          variant_associations: image.variant_associations || [],
          variant_data: variantData
        };
      });

      console.log(`✅ ${imagesForProcessing.length} imagens preparadas com URLs originais`);

      const initialOperation = {
        id: taskId,
        type: "Renomeação de Arquivos",
        status: "processing",
        progress: {
          processed: 0,
          total: safeImages.length,
          successful: 0,
          failed: 0,
          unchanged: 0,
          percentage: 0
        }
      };
      setCurrentOperation(initialOperation);
      setShowProgressModal(true);

      const requestBody = {
        id: taskId,
        template: renameTemplate,
        images: imagesForProcessing,
        storeName: connection.store_name,
        accessToken: connection.access_token
      };

      console.log('📤 Enviando para o Railway (sem attachments)...');
      console.log(`  Total de imagens: ${imagesForProcessing.length}`);

      const response = await fetch(`${RAILWAY_URL}/api/rename/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erro na resposta:', errorText);
        throw new Error(`Erro HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Resposta do servidor:', data);

      if (data.success) {
        monitorTaskProgress(taskId);
      } else {
        throw new Error(data.message || data.detail || 'Erro ao processar renomeação');
      }

    } catch (error) {
      console.error('❌ Erro detalhado:', error);
      
      let errorMessage = 'Erro ao processar renomeação: ';
      if (error.message.includes('Failed to fetch')) {
        errorMessage = 'Erro de conexão com o servidor. Verifique se o servidor está online e acessível.';
      } else if (error.message.includes('NetworkError')) {
        errorMessage = 'Erro de rede. Verifique sua conexão com a internet.';
      } else {
        errorMessage += error.message;
      }

      setShowProgressModal(false);
      setIsProcessing(false);
    }
  }, [safeImages, connection, renameTemplate, ensureProductsAreLoaded, findVariantData, monitorTaskProgress]);

  const handleCancelProcess = useCallback(async () => {
    if (currentTaskId) {
      try {
        const response = await fetch(`${RAILWAY_URL}/api/tasks/cancel/${currentTaskId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          operationCancelled.current = true;
          clearInterval(progressIntervalRef.current);
          setShowProgressModal(false);
          console.log("Renomeação cancelada com sucesso.");
        }
      } catch (error) {
        console.error('Erro ao cancelar tarefa:', error);
      }
    }
  }, [currentTaskId]);

  const insertVariable = useCallback((variable) => {
    setRenameTemplate(prev => prev + " " + variable);
  }, []);

  const presetTemplates = [
    {
      name: "Básico",
      template: "{{ product.title }}-{{ image.position }}",
      description: "Título + posição da imagem",
      example: "camiseta-basica-1"
    },
    {
      name: "Completo",
      template: "{{ product.handle }}-{{ variant.value1 }}-{{ variant.value2 }}-{{ image.position }}",
      description: "Handle + variantes + posição",
      example: "camiseta-basica-azul-p-1"
    },
    {
      name: "SEO Otimizado",
      template: "{{ product.type }}-{{ product.title }}-{{ product.vendor }}-{{ image.position }}",
      description: "Inclui tipo e marca para SEO",
      example: "roupas-camiseta-basica-minha-marca-1"
    },
    {
      name: "Profissional",
      template: "{{ product.vendor }}-{{ product.type }}-{{ variant.value1 }}-{{ image.position }}",
      description: "Template profissional organizado",
      example: "minha-marca-roupas-azul-1"
    }
  ];

  const stepIndicator = (step, title, isActive, isCompleted) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${isActive ? "border-emerald-500 bg-emerald-500/10" : isCompleted ? "border-green-500 bg-green-500/10" : "border-gray-600 bg-gray-800"}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isCompleted ? "bg-green-500 text-white" : isActive ? "bg-emerald-500 text-white" : "bg-gray-600 text-gray-300"}`}>
        {isCompleted ? <CheckCircle className="w-4 h-4" /> : step}
      </div>
      <span className={`font-medium ${isActive ? "text-white" : "text-gray-300"}`}>{title}</span>
    </div>
  );

  const isFormValid = useCallback(() => {
    return renameTemplate.trim() && safeImages.length > 0;
  }, [renameTemplate, safeImages.length]);

  const getTaskData = useCallback(() => {
    const completeProducts = ensureProductsAreLoaded();
    
    const imagesForSchedule = safeImages.map(image => {
      const product = completeProducts.find(p => p.id === image.product_id);
      const variantData = findVariantData(image, product);
      
      return {
        id: image.id,
        product_id: image.product_id,
        product_title: product?.title || image.product_title || '',
        product_handle: product?.handle || image.product_handle || '',
        product_vendor: product?.vendor || image.product_vendor || '',
        product_type: product?.product_type || product?.type || image.product_type || '',
        position: image.position || 1,
        alt: image.alt || '',
        filename: image.filename || '',
        src: image.src || image.url || image.image?.src || '',
        url: image.src || image.url || image.image?.src || '',
        variant_ids: image.variant_ids || [],
        variant_associations: image.variant_associations || [],
        variant_data: variantData
      };
    });

    return {
      template: renameTemplate,
      images: imagesForSchedule,
      itemCount: safeImages.length,
      storeName: connection.store_name,
      accessToken: connection.access_token
    };
  }, [safeImages, connection, renameTemplate, ensureProductsAreLoaded, findVariantData]);

  const handleScheduleTask = useCallback(() => {
    if (!isFormValid()) {
      return;
    }

    if (!connection || !connection.store_name || !connection.access_token) {
      return;
    }

    setShowScheduleModal(true);
  }, [isFormValid, connection]);

  const handleScheduleSuccess = useCallback(async (scheduleInfo) => {
    try {
      const response = await fetch(`${RAILWAY_URL}/api/rename/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: scheduleInfo.taskName,
          scheduled_for: scheduleInfo.scheduledFor,
          priority: scheduleInfo.priority || 'medium',
          description: scheduleInfo.description || '',
          notifications: scheduleInfo.notifications,
          config: getTaskData()
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Erro HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();

      if (data.success) {
        setCurrentStep(1);
        setRenameTemplate("{{ product.title }}-{{ image.position }}");
        setShowScheduleModal(false);
        
        navigate('/TasksScheduled');
      } else {
        throw new Error(data.message || 'Erro ao agendar tarefa');
      }
    } catch (error) {
      console.error('Erro ao agendar tarefa:', error);
    }
  }, [getTaskData, navigate]);

  return (
    <>
      <div className="space-y-6">
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileType className="w-5 h-5 text-emerald-400" />
              Status dos Arquivos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingImages ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                <span className="ml-3 text-gray-300">
                  {scope === 'all' ? 'Carregando todas as imagens da loja...' : 'Carregando imagens atualizadas...'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="text-center p-4 bg-gray-800 rounded-lg border border-gray-700">
                  <div className="text-2xl font-bold text-white">{safeImages.length}</div>
                  <div className="text-gray-300 text-sm">Total de Imagens</div>
                </div>
                <div className="text-center p-4 bg-emerald-900/20 rounded-lg border border-emerald-600/30">
                  <div className="text-2xl font-bold text-emerald-400">{safeImages.length}</div>
                  <div className="text-emerald-300 text-sm">Serão Renomeadas</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-purple-400" />
              Editor de Template de Renomeação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {stepIndicator(1, "Escolher Template", currentStep === 1, currentStep > 1)}
              {stepIndicator(2, "Personalizar", currentStep === 2, currentStep > 2)}
              {stepIndicator(3, "Aplicar", currentStep === 3, false)}
            </div>

            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-5 h-5 text-yellow-400" />
                  <h3 className="text-lg font-medium text-white">Templates Prontos</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {presetTemplates.map(preset => (
                    <button
                      key={preset.name}
                      onClick={() => {
                        setRenameTemplate(preset.template);
                        setCurrentStep(2);
                      }}
                      className="p-4 text-left bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 hover:border-emerald-500/50 transition-all"
                    >
                      <div className="font-medium text-white text-sm mb-2">{preset.name}</div>
                      <div className="text-xs text-gray-400 mb-3">{preset.description}</div>
                      <div className="text-xs text-emerald-300 font-mono bg-gray-900 p-2 rounded">{preset.example}</div>
                    </button>
                  ))}
                </div>
                <Button onClick={() => setCurrentStep(2)} className="w-full bg-emerald-600 hover:bg-emerald-700">
                  Continuar para Personalização
                </Button>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-white">Template Personalizado</h3>
                  <Button variant="outline" onClick={() => setCurrentStep(1)} size="sm">
                    Voltar aos Templates
                  </Button>
                </div>

                <Input
                  value={renameTemplate}
                  onChange={(e) => setRenameTemplate(e.target.value)}
                  placeholder="Digite seu template de renomeação..."
                  className="bg-gray-800 border-gray-600 text-white"
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <HelpCircle className="w-4 h-4" />
                      Variáveis Disponíveis
                    </label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRenameTemplate('')}
                      className="border-gray-500 text-black hover:bg-gray-200 hover:text-black bg-white"
                    >
                      <Trash2 className="w-4 h-4 mr-2 text-black" />
                      Limpar Template
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {availableVariables.map(variable => (
                      <button
                        key={variable.key}
                        onClick={() => insertVariable(variable.key)}
                        className="text-left p-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-600 hover:border-emerald-500/50 transition-all"
                        title={`${variable.description} - Exemplo: ${variable.example}`}
                      >
                        <code className="text-emerald-400 text-xs font-mono">{variable.key}</code>
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={() => setCurrentStep(3)}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                  disabled={!renameTemplate.trim()}
                >
                  Continuar para Aplicação
                </Button>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-white">Revisar e Aplicar</h3>
                  <Button variant="outline" onClick={() => setCurrentStep(2)} size="sm">
                    Editar Template
                  </Button>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-300">Preview (primeiras 3 imagens)</label>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {safeImages.slice(0, 3).map(image => {
                      const renderedName = generatePreview(image);
                      
                      const imageUrl = image.src || image.url || image.image?.src || '';
                      const extractedFilename = extractFilenameFromUrl(imageUrl);
                      const currentName = extractedFilename || image.filename || `imagem-${image.id}.jpg`;
                      const targetExtension = getFileExtension(imageUrl);

                      return (
                        <div key={image.id} className="p-4 bg-gray-800 rounded-lg border border-gray-600">
                          <div className="flex items-start gap-4">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={image.alt || ''}
                                className="w-16 h-16 object-cover rounded border border-gray-600 flex-shrink-0"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  if (e.target.nextSibling) {
                                    e.target.nextSibling.style.display = 'flex';
                                  }
                                }}
                              />
                            ) : null}
                            <div
                              className="w-16 h-16 bg-gray-700 rounded border border-gray-600 flex-shrink-0 items-center justify-center"
                              style={{ display: imageUrl ? 'none' : 'flex' }}
                            >
                              <FileType className="w-8 h-8 text-gray-500" />
                            </div>
                            <div className="flex-1 space-y-3">
                              <div className="font-medium text-white text-sm">{image.product_title}</div>
                              <div className="space-y-2">
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">Nome atual do arquivo:</div>
                                  <div className="text-sm p-2 rounded text-gray-300 bg-gray-700 break-all">
                                    {currentName}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">Novo nome (com template):</div>
                                  <div className="text-sm p-2 rounded border text-emerald-300 bg-emerald-900/20 border-emerald-600/30 break-all">
                                    {renderedName}{targetExtension}
                                  </div>
                                  {targetExtension === '.png' && (
                                    <div className="text-xs text-blue-400 mt-1 flex items-center gap-1">
                                      <Info className="w-3 h-3" />
                                      PNG - Transparência mantida se houver
                                    </div>
                                  )}
                                  {targetExtension === '.webp' && (
                                    <div className="text-xs text-purple-400 mt-1 flex items-center gap-1">
                                      <Info className="w-3 h-3" />
                                      WebP - Formato otimizado
                                    </div>
                                  )}
                                  {targetExtension === '.gif' && (
                                    <div className="text-xs text-yellow-400 mt-1 flex items-center gap-1">
                                      <Info className="w-3 h-3" />
                                      GIF - Animação preservada
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {currentStep === 3 && (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-4">
              {safeImages.length > 0 && renameTemplate.trim() ? (
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-white text-lg">Aplicar Renomeação</h3>
                    <p className="text-sm text-gray-400">
                      {safeImages.length} imagem(ns) pronta(s) para serem aplicadas
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      onClick={handleScheduleTask}
                      disabled={isProcessing || !isFormValid() || isLoadingImages}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      Agendar Tarefa
                    </Button>
                    <Button
                      type="button"
                      onClick={handleApplyRename}
                      disabled={isProcessing || !renameTemplate.trim() || safeImages.length === 0 || isLoadingImages}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-semibold"
                    >
                      {isProcessing ? (
                        <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processando...</>
                      ) : (
                        <><Save className="w-5 h-5 mr-2" /> Aplicar Alterações</>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-gray-400 text-sm text-center py-4">
                  {safeImages.length === 0 ? "Nenhuma imagem selecionada para aplicar renomeação." : "Configure um template para aplicar renomeação."}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <RenameProgressModal
          operation={currentOperation}
          isOpen={showProgressModal}
          onClose={() => setShowProgressModal(false)}
          onCancel={handleCancelProcess}
        />
      </div>

      {showScheduleModal && (
        <ScheduleModal
          isOpen={showScheduleModal}
          onClose={() => setShowScheduleModal(false)}
          taskType="rename_images"
          taskData={getTaskData()}
          onScheduleSuccess={handleScheduleSuccess}
          railwayUrl={RAILWAY_URL}
        />
      )}
    </>
  );
}
