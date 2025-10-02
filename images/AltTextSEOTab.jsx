import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Type,
  Save,
  Wand2,
  Info,
  CheckCircle,
  HelpCircle,
  Lightbulb,
  Loader2,
  X,
  Check,
  Trash2,
  Calendar as CalendarIcon
} from "lucide-react";
import ScheduleModal from "../common/ScheduleModal";
import { imageCacheService } from '@/components/common/ImageCacheManager'; // ADICIONADO

// URL do Railway
const RAILWAY_URL = 'https://shopify-production-8bcd.up.railway.app';
const PROXY_URL = "https://proxy-production-7ed5.up.railway.app";

// Pop-up unificado para Alt-Text
const AltTextProgressModal = ({ operation, isOpen, onClose }) => {
  if (!isOpen || !operation) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {operation.status === "completed" ? (
              <Check className="w-6 h-6 text-green-400" />
            ) : operation.status === "failed" ? (
              <X className="w-6 h-6 text-red-400" />
            ) : (
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
            )}
            Aplicando Alt-Text
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {operation.progress?.processed || 0} de {operation.progress?.total || 0} processadas
              </span>
              <Badge className="bg-blue-900/30 text-blue-300">
                Sistema Inteligente
              </Badge>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-blue-500 h-3 rounded-full transition-all"
                style={{
                  width: `${operation.progress?.total > 0 ?
                    (operation.progress.processed / operation.progress.total) * 100 : 0}%`
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{operation.progress?.successful || 0}</div>
              <div className="text-xs text-gray-400">Atualizados</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">{operation.progress?.failed || 0}</div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-gray-400">{operation.progress?.unchanged || 0}</div>
              <div className="text-xs text-gray-400">Inalterados</div>
            </div>
          </div>
          
          {operation.status === "completed" && (
            <div className="p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <p className="text-green-300 font-medium">✅ Alt-Text aplicado com sucesso!</p>
              <p className="text-green-200 text-sm mt-1">Todas as alterações foram sincronizadas com sua loja Shopify.</p>
            </div>
          )}
          
          {operation.status === "failed" && (
            <div className="p-4 bg-red-900/20 rounded-lg border border-red-600/30">
              <p className="text-red-300 font-medium">❌ Erro na aplicação de alt-text</p>
              <p className="text-red-200 text-sm mt-1">{operation.error || 'Ocorreu um erro ao processar as imagens.'}</p>
            </div>
          )}
          
          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white">
              {operation.status === "completed" || operation.status === "failed" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Pop-up estilizado para alertas
const StyledAlert = ({ isOpen, onClose, title, message, type = "info" }) => {
  if (!isOpen) return null;
  
  const getIcon = () => {
    switch (type) {
      case "success": return <Check className="w-8 h-8 text-green-400" />;
      case "warning": return <HelpCircle className="w-8 h-8 text-yellow-400" />;
      case "error": return <X className="w-8 h-8 text-red-400" />;
      default: return <Info className="w-8 h-8 text-blue-400" />;
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4 mb-6">
            {getIcon()}
            <div className="flex-1">
              <h3 className="text-white text-lg font-semibold mb-2">{title}</h3>
              <p className="text-gray-300 text-sm leading-relaxed">{message}</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-orange-600 hover:bg-orange-700 text-white">
              Entendido
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function AltTextSEOTab({ images: initialImages, allProducts, connection, onOperationStart, onImageUpdate, scope = 'selected' }) {
  const [altTextTemplate, setAltTextTemplate] = useState("{{ product.title }} em {{ variant.value1 }} {{ variant.value2 }}");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [currentOperation, setCurrentOperation] = useState(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [localImages, setLocalImages] = useState([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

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
  }, []);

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
  }, []);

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
  }, [connection, scope, initialImages, makeGraphQLRequest, reconstructOriginalImageUrls]);

  // Usar localImages em vez de initialImages
  const images = localImages || [];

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

  const ensureProductsAreLoaded = () => {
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
  };

  const findVariantData = (image, product) => {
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
  };

  const generatePreview = (image) => {
    const completeProducts = ensureProductsAreLoaded();
    const product = completeProducts.find(p => p.id === image.product_id);
    let preview = altTextTemplate;
    
    const productTitle = product?.title || image.product_title || "";
    const productHandle = product?.handle || image.product_handle || "";
    const productVendor = product?.vendor || image.product_vendor || "";
    const productType = product?.product_type || product?.type || image.product_type || "";
    const imagePosition = image.position || image.order || 1;
    const variantData = findVariantData(image, product);
    
    preview = preview.replace(/\{\{\s*product\.title\s*\}\}/g, productTitle);
    preview = preview.replace(/\{\{\s*product\.handle\s*\}\}/g, productHandle);
    preview = preview.replace(/\{\{\s*product\.vendor\s*\}\}/g, productVendor);
    preview = preview.replace(/\{\{\s*product\.type\s*\}\}/g, productType);
    preview = preview.replace(/\{\{\s*image\.position\s*\}\}/g, imagePosition.toString());
    preview = preview.replace(/\{\{\s*variant\.name1\s*\}\}/g, variantData.name1);
    preview = preview.replace(/\{\{\s*variant\.name2\s*\}\}/g, variantData.name2);
    preview = preview.replace(/\{\{\s*variant\.name3\s*\}\}/g, variantData.name3);
    preview = preview.replace(/\{\{\s*variant\.value1\s*\}\}/g, variantData.value1);
    preview = preview.replace(/\{\{\s*variant\.value2\s*\}\}/g, variantData.value2);
    preview = preview.replace(/\{\{\s*variant\.value3\s*\}\}/g, variantData.value3);
    
    return preview.trim().replace(/\s+/g, ' ').replace(/^\s*-\s*|\s*-\s*$/g, '').replace(/\s*-\s*-\s*/g, ' - ').replace(/\s*,\s*,\s*/g, ', ').replace(/\s+,/g, ',').replace(/,\s*$/g, '');
  };

  const prepareCSVData = () => {
    const completeProducts = ensureProductsAreLoaded();
    
    return images.map(image => {
      const product = completeProducts.find(p => p.id === image.product_id);
      const variantData = findVariantData(image, product);
      
      return {
        image_id: image.id,
        product_id: image.product_id,
        product_title: product?.title || image.product_title || '',
        product_handle: product?.handle || image.product_handle || '',
        product_vendor: product?.vendor || image.product_vendor || '',
        product_type: product?.product_type || product?.type || image.product_type || '',
        image_position: image.position || 1,
        current_alt_text: image.alt || '',
        template_used: altTextTemplate,
        variant_name1: variantData.name1,
        variant_value1: variantData.value1,
        variant_name2: variantData.name2,
        variant_value2: variantData.value2,
        variant_name3: variantData.name3,
        variant_value3: variantData.value3
      };
    });
  };

  const handleApplyAltText = async () => {
    if (images.length === 0) {
      setAlertConfig({ 
        title: "Nenhuma Imagem Selecionada", 
        message: "Nenhuma imagem foi selecionada pelos filtros. Ajuste os filtros e tente novamente.", 
        type: "warning" 
      });
      setShowAlert(true);
      return;
    }
    
    setIsProcessing(true);
    const taskId = 'alt_text_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    const operation = { 
      id: taskId,
      type: "Aplicação de Alt-Text", 
      status: "processing", 
      progress: { total: images.length, processed: 0, successful: 0, failed: 0, unchanged: 0 } 
    };
    
    setCurrentOperation(operation);
    setActiveTask(operation);
    setShowProgressModal(true);
    
    try {
      const csvData = prepareCSVData();
      
      console.log('🚀 Enviando para processamento em background...');
      
      // Enviar para processar em background
      const response = await fetch(`${RAILWAY_URL}/process-alt-text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: taskId,
          csvData: csvData,
          storeName: connection.store_name,
          accessToken: connection.access_token
        })
      });
      
      if (!response.ok) {
        throw new Error(`Erro ao processar: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Tarefa iniciada:', result);
      
      // Iniciar polling para verificar progresso
      let pollInterval;
      let pollCount = 0;
      const maxPolls = 600; // 30 minutos
      
      const pollProgress = async () => {
        try {
          pollCount++;
          const statusResponse = await fetch(`${RAILWAY_URL}/task-status/${taskId}`);
          
          if (statusResponse.ok) {
            const taskStatus = await statusResponse.json();
            
            console.log(`📈 Status: ${taskStatus.status} | Progresso: ${taskStatus.progress?.processed}/${taskStatus.progress?.total}`);
            
            // Atualizar estado local
            setCurrentOperation(prev => ({
              ...prev,
              status: taskStatus.status,
              progress: taskStatus.progress || prev.progress,
              error_message: taskStatus.error_message
            }));
            
            // Atualizar imagens localmente se houver resultados
            if (taskStatus.results && Array.isArray(taskStatus.results)) {
              taskStatus.results.forEach(res => {
                if (res.status === 'success' && onImageUpdate) {
                  onImageUpdate(res.image_id, { alt: res.new_alt });
                }
              });
            }
            
            // Verificar se terminou
            if (['completed', 'failed', 'cancelled', 'completed_with_errors'].includes(taskStatus.status)) {
              clearInterval(pollInterval);
              setIsProcessing(false);
              
              if (taskStatus.progress?.successful > 0) {
                console.log('✅ Alt-text aplicado com sucesso!');
                sessionStorage.setItem('images_need_refresh', 'true');
                window.dispatchEvent(new CustomEvent('imagesDataUpdated'));
                
                // ADICIONADO - Atualizar cache após sucesso
                await imageCacheService.handleImageUpdate(taskId, connection);
              }
            }
            
            if (pollCount >= maxPolls) {
              clearInterval(pollInterval);
              setIsProcessing(false);
            }
          }
        } catch (error) {
          console.error(`❌ Erro no polling: ${error.message}`);
        }
      };
      
      // Iniciar polling após 2 segundos
      setTimeout(pollProgress, 2000);
      pollInterval = setInterval(pollProgress, 3000);
      
    } catch (error) {
      console.error('❌ Erro geral:', error);
      setCurrentOperation(prev => ({
        ...prev,
        status: "failed",
        error: error.message
      }));
      setIsProcessing(false);
    }
  };

  const handleScheduleTask = () => {
    if (images.length === 0) {
      setAlertConfig({ 
        title: "Nenhuma Imagem Selecionada", 
        message: "Nenhuma imagem foi selecionada pelos filtros.", 
        type: "warning" 
      });
      setShowAlert(true);
      return;
    }
    setShowScheduleModal(true);
  };

  const handleScheduleSuccess = async (scheduleInfo) => {
  console.log('📅 Agendando alt-text:', scheduleInfo);
  
  try {
    const csvData = prepareCSVData();
    
    const response = await fetch(`${RAILWAY_URL}/api/tasks/schedule-alt-text`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: scheduleInfo.name || `Alt-Text SEO - ${images.length} imagens`,
        scheduled_for: scheduleInfo.scheduledDate || scheduleInfo.scheduled_for,
        priority: scheduleInfo.priority || 'medium',
        description: scheduleInfo.description || `Aplicar alt-text em ${images.length} imagens`,
        
        // ✅ ADICIONAR NOTIFICAÇÕES
        notifications: scheduleInfo.notifications,
        notification_scheduled_for: scheduleInfo.notification_scheduled_for,
        
        config: {
          csvData: csvData,
          storeName: connection.store_name,
          accessToken: connection.access_token,
          itemCount: images.length,
          
          // ✅ ADICIONAR INFO DA TAREFA
          task_info: scheduleInfo.task_info,
          estimated_duration: scheduleInfo.estimated_duration
        }
      })
    });
    
    if (!response.ok) {
      throw new Error('Erro ao agendar tarefa');
    }
    
    const result = await response.json();
    console.log('✅ Tarefa agendada com notificações:', result);
    
    setShowScheduleModal(false);
    
  } catch (error) {
    console.error('❌ Erro ao agendar:', error);
    setAlertConfig({ 
      title: "Erro ao Agendar", 
      message: error.message, 
      type: "error" 
    });
    setShowAlert(true);
  }
};

  const getTaskData = () => {
    const csvData = prepareCSVData();
    return {
      csvData: csvData,
      itemCount: images.length,
      taskType: 'alt_text',
      config: {
        csvData: csvData,
        storeName: connection?.store_name,
        accessToken: connection?.access_token,
        itemCount: images.length,
        template: altTextTemplate
      }
    };
  };

  const insertVariable = (variable) => { 
    setAltTextTemplate(prev => prev + " " + variable); 
  };

  const presetTemplates = [
    { name: "Básico", template: "{{ product.title }}", description: "Apenas o título do produto", example: "Camiseta Básica" },
    { name: "Completo", template: "{{ product.title }} - {{ variant.value1 }} {{ variant.value2 }}", description: "Título + valores das variantes", example: "Camiseta Básica - Azul P" },
    { name: "SEO Otimizado", template: "{{ product.title }} {{ product.type }} - {{ product.vendor }}", description: "Inclui tipo e marca para SEO", example: "Camiseta Básica Roupas - Minha Marca" },
    { name: "Descritivo Premium", template: "{{ product.title }} {{ product.type }} em {{ variant.name1 }} {{ variant.value1 }} - Qualidade {{ product.vendor }}", description: "Template completo e descritivo", example: "Camiseta Básica Roupas em Cor Azul - Qualidade Minha Marca" }
  ];

  const stepIndicator = (step, title, isActive, isCompleted) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${isActive ? "border-orange-500 bg-orange-500/10" : isCompleted ? "border-green-500 bg-green-500/10" : "border-gray-600 bg-gray-800"}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isCompleted ? "bg-green-500 text-white" : isActive ? "bg-orange-500 text-white" : "bg-gray-600 text-gray-300"}`}>
        {isCompleted ? <CheckCircle className="w-4 h-4" /> : step}
      </div>
      <span className={`font-medium ${isActive ? "text-white" : "text-gray-300"}`}>{title}</span>
    </div>
  );
  
  return (
    <div className="space-y-6">
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Type className="w-5 h-5 text-blue-400" />
            Status do Alt-Text (SEO)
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-gray-800 rounded-lg border border-gray-700">
                <div className="text-2xl font-bold text-white">{images.length}</div>
                <div className="text-gray-300 text-sm">Total de Imagens</div>
              </div>
              <div className="text-center p-4 bg-red-900/20 rounded-lg border border-red-600/30">
                <div className="text-2xl font-bold text-red-400">
                  {images.filter(img => !img.alt || img.alt.trim() === '').length}
                </div>
                <div className="text-red-300 text-sm">Sem Alt-Text</div>
              </div>
              <div className="text-center p-4 bg-green-900/20 rounded-lg border border-green-600/30">
                <div className="text-2xl font-bold text-green-400">
                  {images.filter(img => img.alt && img.alt.trim() !== '').length}
                </div>
                <div className="text-green-300 text-sm">Com Alt-Text</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-400" />
            Editor de Template Alt-Text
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
                      setAltTextTemplate(preset.template); 
                      setCurrentStep(2); 
                    }} 
                    className="p-4 text-left bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 hover:border-purple-500/50 transition-all"
                  >
                    <div className="font-medium text-white text-sm mb-2">{preset.name}</div>
                    <div className="text-xs text-gray-400 mb-3">{preset.description}</div>
                    <div className="text-xs text-purple-300 font-mono bg-gray-900 p-2 rounded">{preset.example}</div>
                  </button>
                ))}
              </div>
              <Button 
                onClick={() => setCurrentStep(2)} 
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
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
              <Textarea 
                value={altTextTemplate} 
                onChange={(e) => setAltTextTemplate(e.target.value)} 
                placeholder="Digite seu template de alt-text..." 
                className="bg-gray-800 border-gray-600 text-white min-h-20" 
                rows={3}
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
                    onClick={() => setAltTextTemplate('')} 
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
                      className="text-left p-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-600 hover:border-purple-500/50 transition-all" 
                      title={`${variable.description} - Exemplo: ${variable.example}`}
                    >
                      <code className="text-purple-400 text-xs font-mono">{variable.key}</code>
                    </button>
                  ))}
                </div>
              </div>
              <Button 
                onClick={() => setCurrentStep(3)} 
                className="w-full bg-purple-600 hover:bg-purple-700" 
                disabled={!altTextTemplate.trim()}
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
                  {images.slice(0, 3).map(image => {
                    const renderedText = generatePreview(image);
                    const hasAlt = image.alt && image.alt.trim() !== '';
                    const currentAlt = hasAlt ? image.alt : "❌ Sem alt-text";
                    const altTextColor = hasAlt ? "text-gray-300 bg-gray-700" : "text-red-300 bg-red-900/20 border border-red-600/30";
                    
                    const imageUrl = image.url || image.src || image.image_url || image.original_src || '';
                    
                    return (
                      <div key={image.id} className="p-4 bg-gray-800 rounded-lg border border-gray-600">
                        <div className="flex items-start gap-4">
                          {imageUrl ? (
                            <img 
                              src={imageUrl} 
                              alt="" 
                              className="w-16 h-16 object-cover rounded border border-gray-600 flex-shrink-0"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="%23666" stroke-width="2"%3E%3Crect x="3" y="3" width="18" height="18" rx="2" ry="2"/%3E%3Ccircle cx="8.5" cy="8.5" r="1.5"/%3E%3Cpath d="m21 15-5-5L5 21"/%3E%3C/svg%3E';
                              }}
                            />
                          ) : (
                            <div className="w-16 h-16 bg-gray-700 rounded border border-gray-600 flex items-center justify-center flex-shrink-0">
                              <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                          <div className="flex-1 space-y-3">
                            <div className="font-medium text-white text-sm">{image.product_title || 'Produto sem título'}</div>
                            <div className="space-y-2">
                              <div>
                                <div className="text-xs text-gray-400 mb-1">
                                  Atual: {hasAlt ? '✅ Alt-text configurado' : '❌ Sem alt-text'}
                                </div>
                                <div className={`text-sm p-2 rounded ${altTextColor}`}>
                                  "{currentAlt}"
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-400 mb-1">Novo (com template):</div>
                                <div className="text-sm p-2 rounded border text-green-300 bg-green-900/20 border-green-600/30">
                                  "{renderedText}"
                                </div>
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
            {images.length > 0 && altTextTemplate.trim() ? (
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-white text-lg">Aplicar Alterações</h3>
                  <p className="text-sm text-gray-400">
                    {images.length} imagem(ns) pronta(s) para serem aplicadas
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    onClick={handleScheduleTask}
                    disabled={isProcessing || isLoadingImages}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
                  >
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    Agendar Tarefa
                  </Button>

                  <Button
                    type="button"
                    onClick={handleApplyAltText}
                    disabled={isProcessing || isLoadingImages}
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
                {images.length === 0 ? 
                  "Nenhuma imagem selecionada para aplicar alt-text." : 
                  "Configure um template para aplicar alterações."}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <AltTextProgressModal 
        operation={currentOperation} 
        isOpen={showProgressModal} 
        onClose={() => setShowProgressModal(false)}
      />
      
      <StyledAlert 
        isOpen={showAlert} 
        onClose={() => setShowAlert(false)} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type}
      />

      <ScheduleModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        taskType="alt_text"
        taskData={getTaskData()}
        onScheduleSuccess={handleScheduleSuccess}
      />
    </div>
  );
}