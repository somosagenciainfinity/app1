import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Zap,
  AlertTriangle,
  Maximize2,
  TrendingDown,
  Eye,
  Save,
  Loader2,
  Check,
  X,
  CalendarIcon
} from "lucide-react";

import ScheduleModal from "../common/ScheduleModal";
import { imageCacheService } from '@/components/common/ImageCacheManager';
import { wsService } from '@/components/common/WebSocketService'; // ADICIONADO

// Modal de progresso para otimização
const OptimizationProgressModal = ({ operation, isOpen, onClose }) => {
  if (!isOpen || !operation) return null;

  const progress = operation.progress || {
    processed: 0,
    total: 0,
    successful: 0,
    failed: 0,
    percentage: 0
  };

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
              <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
            )}
            Otimizando Imagens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {progress.processed} de {progress.total} processadas
              </span>
              <Badge className="bg-orange-900/30 text-orange-300">
                Redimensionamento
              </Badge>
            </div>

            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-orange-500 h-3 rounded-full transition-all"
                style={{
                  width: `${progress.total > 0 ? (progress.processed / progress.total) * 100 : 0}%`
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">
                {progress.successful}
              </div>
              <div className="text-xs text-gray-400">Otimizadas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">
                {progress.failed}
              </div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-blue-400">
                {operation.settings?.targetHeight || 800}px
              </div>
              <div className="text-xs text-gray-400">Nova Altura</div>
            </div>
          </div>

          {operation.status === "completed" && (
            <div className="p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <p className="text-green-300 font-medium">
                ✅ Otimização concluída com sucesso!
              </p>
              <p className="text-green-200 text-sm mt-1">
                Todas as alterações foram aplicadas na sua loja Shopify.
              </p>
            </div>
          )}

          {operation.status === "failed" && (
            <div className="p-4 bg-red-900/20 rounded-lg border border-red-600/30">
              <p className="text-red-300 font-medium">
                ❌ Erro na Otimização!
              </p>
              <p className="text-red-200 text-sm mt-1">
                {operation.error || "Ocorreu um erro inesperado durante a otimização."}
              </p>
            </div>
          )}

          {operation.status === "completed_with_errors" && (
            <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-600/30">
              <p className="text-yellow-300 font-medium">
                ⚠️ Otimização concluída com alguns erros
              </p>
              <p className="text-yellow-200 text-sm mt-1">
                {progress.successful} imagens otimizadas com sucesso, {progress.failed} falharam.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-orange-600 hover:bg-orange-700 text-white">
              {["completed", "failed", "completed_with_errors"].includes(operation.status) ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function OptimizationTab({ images: initialImages = [], connection = {}, onOperationStart, onImageUpdate, onOperationComplete, scope = 'selected' }) {
  const [targetHeight, setTargetHeight] = useState([800]);
  const [showPreview, setShowPreview] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [currentOperation, setCurrentOperation] = useState(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [localImages, setLocalImages] = useState([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

  const RAILWAY_URL = "https://proxy-production-7ed5.up.railway.app";

  // Função auxiliar para fazer requisições GraphQL (usando useCallback)
  const makeGraphQLRequest = useCallback(async (cleanStore, accessToken, query, variables = {}, retryCount = 0) => {
    const maxRetries = 3;
    const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/graphql.json`;
    const proxyUrl = `${RAILWAY_URL}/proxy?url=${encodeURIComponent(graphqlUrl)}`;
    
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
  }, [RAILWAY_URL]);

  // Função para reconstruir URLs originais
  const reconstructOriginalImageUrls = (images) => {
  return images.map(image => {
    let originalUrl = image.url || image.src;
    if (originalUrl) {
      // Limpar modificadores de tamanho da URL
      originalUrl = originalUrl.replace(/_\d+x\d*\./g, '.');
      originalUrl = originalUrl.replace(/_\d+x\./g, '.');
      originalUrl = originalUrl.replace(/_x\d+\./g, '.');
      originalUrl = originalUrl.replace(/_crop_[^.]*\./g, '.');
      originalUrl = originalUrl.replace(/_thumb\./g, '.');
      
      // NÃO forçar conversão para PNG - manter formato original
      return {
        ...image,
        url: originalUrl, // Usar URL original limpa
        src: originalUrl,
        originalUrl: originalUrl,
        reconstructedUrl: originalUrl
      };
    }
    return image;
  });
};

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

        // Determinar quais produtos buscar baseado no escopo
        let productIdsToFetch = null;
        
        if (scope === 'selected' && initialImages.length > 0) {
          // Extrair IDs únicos dos produtos das imagens iniciais
          productIdsToFetch = [...new Set(initialImages.map(img => img.product_id))];
          console.log(`📦 Buscando ${productIdsToFetch.length} produtos específicos`);
        } else if (scope === 'collection' && initialImages.length > 0) {
          // Para coleção, também usar os IDs dos produtos das imagens iniciais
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

          // Processar produtos e extrair imagens
          productsData.edges.forEach(edge => {
            const product = edge.node;
            const productId = parseInt(product.id.split('/').pop());
            
            // Se temos uma lista específica de produtos, filtrar
            if (productIdsToFetch && !productIdsToFetch.includes(productId)) {
              return; // Pular este produto se não estiver na lista
            }

            // Coletar IDs de variantes para cada imagem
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

            // Reconstruir URLs originais
            const images = reconstructOriginalImageUrls(rawImages);
            allImages.push(...images);
          });

          hasNextPage = productsData.pageInfo.hasNextPage;
          cursor = productsData.pageInfo.endCursor;

          // Se estamos buscando produtos específicos e já temos todos, parar
          if (productIdsToFetch && allImages.length >= initialImages.length) {
            hasNextPage = false;
          }

          // Delay entre requisições para evitar rate limit
          if (hasNextPage) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }

        console.log(`✅ Total de imagens carregadas via GraphQL: ${allImages.length}`);
        setLocalImages(allImages);
        
      } catch (error) {
        console.error('Erro ao buscar produtos via GraphQL:', error);
        
        // Fallback: tentar usar window.allShopifyProducts se disponível
        if (window.allShopifyProducts && window.allShopifyProducts.length > 0) {
          console.log('📦 Usando fallback window.allShopifyProducts');
          const fallbackImages = [];
          
          // Determinar quais produtos usar baseado no escopo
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
          // Se tudo falhar, usar as imagens iniciais
          setLocalImages(initialImages);
        }
      } finally {
        setIsLoadingImages(false);
      }
    };

    fetchProducts();
  }, [connection, scope, initialImages, makeGraphQLRequest]); // Recarrega quando connection ou scope mudar

  // Validação de dados
  const safeImages = localImages || [];
  const hasValidConnection = connection && connection.store_name && connection.access_token;

  const largeImages = safeImages.filter(img =>
    img?.dimensions?.width > 1200 || img?.dimensions?.height > 1200
  );

  const calculateOptimization = (originalWidth, originalHeight, targetH) => {
    if (!originalWidth || !originalHeight || originalHeight <= targetH) {
      return {
        newWidth: originalWidth || 0,
        newHeight: originalHeight || 0,
        savings: 0,
        needsOptimization: false
      };
    }

    const ratio = originalWidth / originalHeight;
    const newHeight = targetH;
    const newWidth = Math.round(newHeight * ratio);
    const originalPixels = originalWidth * originalHeight;
    const newPixels = newWidth * newHeight;
    const savings = Math.round(((originalPixels - newPixels) / originalPixels) * 100);

    return {
      newWidth,
      newHeight,
      savings,
      needsOptimization: true
    };
  };

  const imagesToOptimize = safeImages.filter(img => {
    if (!img?.dimensions?.width || !img?.dimensions?.height) return false;
    const opt = calculateOptimization(img.dimensions.width, img.dimensions.height, targetHeight[0]);
    return opt.needsOptimization;
  });

  // Função auxiliar para extrair o nome do arquivo da URL (VERSÃO SIMPLIFICADA)
  const extractFilenameFromUrl = (url) => {
    if (!url) return null;
    
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      
      // Pegar apenas o nome do arquivo
      const parts = pathname.split('/');
      let filename = parts[parts.length - 1];
      
      // Remover query params
      filename = filename.split('?')[0];
      
      // Separar nome e extensão
      const lastDotIndex = filename.lastIndexOf('.');
      let nameWithoutExt = filename;
      let extension = '';
      
      if (lastDotIndex > -1) {
        nameWithoutExt = filename.substring(0, lastDotIndex);
        extension = filename.substring(lastDotIndex);
      }
      
      // Procurar pelo último underscore
      const lastUnderscoreIndex = nameWithoutExt.lastIndexOf('_');
      
      // Se encontrou underscore, verificar se o que vem depois parece ser um UUID/hash
      if (lastUnderscoreIndex > -1) {
        const afterUnderscore = nameWithoutExt.substring(lastUnderscoreIndex + 1);
        
        // Se tem 32+ caracteres e só contém hex e hífens, é provavelmente um UUID
        if (afterUnderscore.length >= 32 && /^[a-f0-9-]+$/i.test(afterUnderscore)) {
          // Remove o underscore e tudo depois dele
          nameWithoutExt = nameWithoutExt.substring(0, lastUnderscoreIndex);
        }
      }
      
      // Reconstruir nome limpo com extensão
      return nameWithoutExt + extension;
      
    } catch (e) {
      console.error('Erro ao extrair nome do arquivo:', e);
      return null;
    }
  };

  // Preparar imagens com estrutura completa
  const prepareImagesForOptimization = () => {
    return imagesToOptimize.map(img => {
      const imageUrl = img.src || img.url;
      const extractedFilename = extractFilenameFromUrl(imageUrl);
      
      return {
        id: img.id,
        product_id: img.product_id,
        position: img.position || 1,
        src: imageUrl,
        url: imageUrl,
        filename: extractedFilename || img.filename || `image-${img.id}.jpg`, // Usar nome extraído da URL
        original_filename: extractedFilename, // Enviar também o nome original
        alt: img.alt || '',
        dimensions: {
          width: img.dimensions?.width || 0,
          height: img.dimensions?.height || 0
        },
        variant_ids: img.variant_ids || [],
        product_title: img.product_title || ''
      };
    });
  };

  const isFormValid = () => {
    return imagesToOptimize.length > 0 && hasValidConnection;
  };

  const getTaskData = () => {
    return {
      targetHeight: targetHeight[0],
      images: prepareImagesForOptimization(),
      itemCount: imagesToOptimize.length
    };
  };

  const handleScheduleTask = () => {
    if (!isFormValid()) {
      console.error("Formulário inválido:", {
        imagesToOptimize: imagesToOptimize.length,
        hasValidConnection,
        connection
      });
      alert("Não há imagens para otimizar ou conexão inválida");
      return;
    }
    setShowScheduleModal(true);
  };

  const handleScheduleSuccess = async (scheduleInfo) => {
    setShowScheduleModal(false);
    
    if (!hasValidConnection) {
      alert("Conexão com a loja não configurada");
      return;
    }

    try {
      const taskData = getTaskData();
      console.log("Agendando tarefa com dados:", taskData);

      const response = await fetch(`${RAILWAY_URL}/api/images/schedule-optimization`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: scheduleInfo.taskName,
          scheduled_for: scheduleInfo.scheduledFor,
          priority: scheduleInfo.priority || 'medium',
          description: scheduleInfo.description || '',
          notifications: scheduleInfo.notifications,
          config: {
            ...taskData,
            storeName: connection.store_name,
            accessToken: connection.access_token
          }
        })
      });

      const result = await response.json();
      
      if (result.success) {
        console.log(`Tarefa "${scheduleInfo.taskName}" agendada para ${scheduleInfo.scheduledFor}`);
        
        if (onOperationStart) {
          onOperationStart({
            id: result.taskId,
            type: "Otimização de Imagens",
            status: "scheduled",
            scheduled_for: scheduleInfo.scheduledFor,
            name: scheduleInfo.taskName
          });
        }
      } else {
        throw new Error(result.message || 'Erro ao agendar tarefa');
      }
    } catch (error) {
      console.error('❌ Erro ao agendar:', error);
      alert(`Erro ao agendar tarefa: ${error.message}`);
    }
  };

  const handleOptimize = async () => {
    if (!hasValidConnection) {
      console.error("Conexão inválida:", connection);
      alert("Conexão com a loja não configurada");
      return;
    }

    if (imagesToOptimize.length === 0) {
      alert("Não há imagens para otimizar");
      return;
    }

    setIsProcessing(true);

    const operation = {
      id: `optimize-${Date.now()}`,
      type: "Otimização de Imagens",
      status: "processing",
      progress: {
        total: imagesToOptimize.length,
        processed: 0,
        successful: 0,
        failed: 0,
        percentage: 0
      },
      settings: { 
        targetHeight: targetHeight[0] 
      },
      error: null
    };

    setCurrentOperation(operation);
    setShowProgressModal(true);
    if (onOperationStart) {
      onOperationStart(operation);
    }

    try {
      const optimizationData = {
        images: prepareImagesForOptimization(),
        targetHeight: targetHeight[0],
        storeName: connection.store_name,
        accessToken: connection.access_token
      };

      console.log("Enviando dados para otimização:", {
        ...optimizationData,
        targetHeight: targetHeight[0]
      });

      const response = await fetch(`${RAILWAY_URL}/api/images/optimize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(optimizationData)
      });

      console.log("Status da resposta:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Erro na resposta:", errorText);
        throw new Error(`Erro HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log("Resultado da otimização:", result);
      
      if (result.success) {
        const taskId = result.taskId;
        
        const checkProgress = setInterval(async () => {
          try {
            const statusResponse = await fetch(`${RAILWAY_URL}/task-status/${taskId}`);
            
            if (!statusResponse.ok) {
              console.error("Erro ao verificar status:", statusResponse.status);
              throw new Error(`Erro ao verificar status: ${statusResponse.status}`);
            }
            
            const statusData = await statusResponse.json();
            console.log("Status da tarefa:", statusData);
            
            const updatedOperation = {
              ...operation,
              progress: statusData.progress || operation.progress,
              status: statusData.status || operation.status,
              error: statusData.error || null
            };
            
            setCurrentOperation(updatedOperation);
            
            if (["completed", "failed", "completed_with_errors", "not_found"].includes(statusData.status)) {
              clearInterval(checkProgress);
              setIsProcessing(false);
              
              // Se teve sucesso, atualizar cache local
              if (statusData.status === "completed" || statusData.status === "completed_with_errors") {
                await imageCacheService.handleImageUpdate(taskId, connection);
                
                // Chamar callback de operação completa se existir
                if (onOperationComplete && statusData.results) {
                  const affectedProductIds = [...new Set(statusData.results.map(r => r.product_id))];
                  onOperationComplete(affectedProductIds);
                }
              }
              
              // Atualizar imagens localmente se houver onImageUpdate
              if (onImageUpdate && statusData.results) {
                statusData.results.forEach(result => {
                  if (result.status === 'success' && result.new_image_id) {
                    // Notificar o componente pai sobre a atualização
                    onImageUpdate(result.image_id, {
                      id: result.new_image_id,
                      needs_refresh: true
                    });
                  }
                });
              }
              
              if (onOperationStart) {
                onOperationStart(updatedOperation);
              }
            }
          } catch (error) {
            console.error('Erro ao verificar progresso:', error);
            clearInterval(checkProgress);
            setIsProcessing(false);
            
            const errorOperation = {
              ...operation,
              status: "failed",
              error: error.message
            };
            setCurrentOperation(errorOperation);
            
            if (onOperationStart) {
              onOperationStart(errorOperation);
            }
          }
        }, 1000);
        
      } else {
        throw new Error(result.message || 'Erro ao iniciar otimização');
      }

    } catch (error) {
      console.error('❌ Erro na otimização:', error);
      const errorOperation = {
        ...operation,
        status: "failed",
        error: error.message
      };
      setCurrentOperation(errorOperation);
      setIsProcessing(false);
      
      if (onOperationStart) {
        onOperationStart(errorOperation);
      }
    }
  };

  const totalOriginalPixels = safeImages.reduce((sum, img) => {
    if (!img?.dimensions?.width || !img?.dimensions?.height) return sum;
    return sum + (img.dimensions.width * img.dimensions.height);
  }, 0);

  const totalOptimizedPixels = safeImages.reduce((sum, img) => {
    if (!img?.dimensions?.width || !img?.dimensions?.height) return sum;
    const opt = calculateOptimization(img.dimensions.width, img.dimensions.height, targetHeight[0]);
    return sum + (opt.newWidth * opt.newHeight);
  }, 0);

  const overallSavings = totalOriginalPixels > 0
    ? Math.round(((totalOriginalPixels - totalOptimizedPixels) / totalOriginalPixels) * 100)
    : 0;

  return (
    <>
      <div className="space-y-6">

        {/* Warning Card - CORRIGIDO COM AS CORES DO AdvancedProcessingTab */}
        <Card className="bg-red-900/20 border border-red-700/60">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-red-300 font-medium text-lg mb-2">Operação Irreversível</h4>
                <p className="text-red-200 text-sm leading-relaxed">
                  A otimização de imagens irá <strong>substituir as imagens originais</strong> por versões redimensionadas.
                  Esta ação não pode ser desfeita. Certifique-se de ter backup das imagens originais antes de prosseguir.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Overview */}
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Maximize2 className="w-5 h-5 text-green-400" />
              Status das Imagens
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-gray-800 rounded-lg border border-gray-700">
                  <div className="text-2xl font-bold text-white">{safeImages.length}</div>
                  <div className="text-gray-300 text-sm">Total de Imagens</div>
                </div>
                <div className="text-center p-4 bg-orange-900/20 rounded-lg border border-orange-600/30">
                  <div className="text-2xl font-bold text-orange-400">{largeImages.length}</div>
                  <div className="text-orange-300 text-sm">Grandes (&gt;1200px)</div>
                </div>
                <div className="text-center p-4 bg-blue-900/20 rounded-lg border border-blue-600/30">
                  <div className="text-2xl font-bold text-blue-400">{imagesToOptimize.length}</div>
                  <div className="text-blue-300 text-sm">Serão Otimizadas</div>
                </div>
                <div className="text-center p-4 bg-green-900/20 rounded-lg border border-green-600/30">
                  <div className="text-2xl font-bold text-green-400">{overallSavings}%</div>
                  <div className="text-green-300 text-sm">Economia Estimada</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Optimization Settings */}
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              Configurações de Otimização
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-gray-300">Altura Alvo (pixels)</label>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white">{targetHeight[0]}px</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPreview(!showPreview)}
                    className="bg-white border-gray-400 text-black hover:bg-gray-200 hover:text-gray-700"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    {showPreview ? "Ocultar" : "Mostrar"} Preview
                  </Button>
                </div>
              </div>

              <div className="px-3">
                <Slider
                  value={targetHeight}
                  onValueChange={setTargetHeight}
                  min={400}
                  max={2000}
                  step={50}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-2">
                  <span>400px</span>
                  <span>800px (Recomendado)</span>
                  <span>1200px</span>
                  <span>2000px</span>
                </div>
              </div>

              <div className="p-4 bg-blue-900/20 rounded-lg border border-blue-600/30">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-300 font-medium text-sm">Impacto da Otimização</span>
                </div>
                <div className="text-sm text-blue-200">
                  <p>• Altura alvo: <strong>{targetHeight[0]}px</strong> (proporção mantida)</p>
                  <p>• <strong>{imagesToOptimize.length}</strong> imagens serão otimizadas</p>
                  <p>• <strong>{safeImages.length - imagesToOptimize.length}</strong> já estão no tamanho adequado</p>
                  <p>• Economia estimada: <strong>{overallSavings}%</strong> no tamanho total</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preview Section */}
        {showPreview && safeImages.length > 0 && (
          <Card className="bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-purple-400" />
                Preview da Otimização (primeiras 5 imagens)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {safeImages.slice(0, 5).map(image => {
                  if (!image?.dimensions?.width || !image?.dimensions?.height) return null;
                  
                  const opt = calculateOptimization(
                    image.dimensions.width,
                    image.dimensions.height,
                    targetHeight[0]
                  );

                  return (
                    <div key={image.id} className="p-4 bg-gray-800 rounded-lg border border-gray-600">
                      <div className="flex items-start gap-4">
                        <img
                          src={image.url || image.src}
                          alt=""
                          className="w-20 h-20 object-cover rounded border border-gray-600"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-white text-sm mb-3">{image.product_title || 'Produto'}</div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <div className="text-gray-400 mb-1">Atual:</div>
                              <div className="text-white">
                                {image.dimensions.width} × {image.dimensions.height}px
                              </div>
                            </div>

                            <div>
                              <div className="text-gray-400 mb-1">
                                {opt.needsOptimization ? "Otimizada:" : "Já otimizada:"}
                              </div>
                              <div className={opt.needsOptimization ? "text-green-300" : "text-gray-300"}>
                                {opt.newWidth} × {opt.newHeight}px
                              </div>
                            </div>
                          </div>

                          {opt.needsOptimization && (
                            <div className="mt-2">
                              <Badge className="bg-green-900/30 text-green-300 border border-green-600/30">
                                {opt.savings}% menor
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Button */}
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge className="bg-orange-900/30 text-orange-300 border border-orange-600/30">
                    {imagesToOptimize.length} imagens serão otimizadas
                  </Badge>
                  <Badge className="bg-green-900/30 text-green-300 border border-green-600/30">
                    {overallSavings}% economia estimada
                  </Badge>
                </div>
                {!hasValidConnection && (
                  <p className="text-sm text-yellow-400">
                    ⚠️ Conecte-se a uma loja para otimizar imagens
                  </p>
                )}
                {imagesToOptimize.length === 0 && hasValidConnection && (
                  <p className="text-sm text-blue-400">
                    ℹ️ Todas as imagens já estão otimizadas
                  </p>
                )}
                {imagesToOptimize.length > 0 && hasValidConnection && (
                  <p className="text-sm text-red-400">
                    ⚠️ Operação irreversível - substitui imagens originais
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleScheduleTask}
                  disabled={isProcessing || !isFormValid() || isLoadingImages}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
                >
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  Agendar Tarefa
                </Button>

                <Button
                  onClick={handleOptimize}
                  disabled={isProcessing || !isFormValid() || isLoadingImages}
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4 mr-2" />
                  )}
                  {isProcessing ? "Otimizando..." : `Otimizar ${imagesToOptimize.length} Imagens`}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Modal */}
        <OptimizationProgressModal
          operation={currentOperation}
          isOpen={showProgressModal}
          onClose={() => setShowProgressModal(false)}
        />
      </div>

      {/* Schedule Modal */}
      <ScheduleModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        taskType="image_processing"
        taskData={getTaskData()}
        onScheduleSuccess={handleScheduleSuccess}
      />
    </>
  );
}
