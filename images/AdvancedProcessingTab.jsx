import React, { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Wand2, AlertTriangle, Loader2, X, Key, Check, ChevronDown, ChevronUp, Image as ImageIcon, ArrowLeft, RefreshCw } from "lucide-react";
import { processImagesCutout } from "@/api/functions";
import { imageCacheService, useImageCache } from '@/components/common/ImageCacheManager';
import { wsService } from '@/components/common/WebSocketService';

// Modal de Progress Unificado
const UnifiedProgressModal = ({ operation, isOpen, onClose, onCancelProcess }) => {
  const [showDetails, setShowDetails] = useState(false);
  if (!isOpen || !operation) return null;

  const getStatusIcon = () => {
    const status = operation.status || "processing";
    switch (status) {
      case "processing":
        return <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />;
      case "paused":
        return <AlertTriangle className="w-6 h-6 text-yellow-400" />;
      case "completed":
        return <Check className="w-6 h-6 text-green-400" />;
      case "failed":
      case "cancelled":
        return <AlertTriangle className="w-6 h-6 text-red-400" />;
      default:
        return <Loader2 className="w-6 h-6 text-gray-400" />;
    }
  };

  const progress = operation.progress || {};
  const processed = Number(progress.processed) || 0;
  const total = Number(progress.total) || 0;
  const successful = Number(progress.successful) || 0;
  const failed = Number(progress.failed) || 0;
  const remaining = Number(progress.remaining) || 0;
  const errors = operation.errors || [];
  const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {getStatusIcon()}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl">Processando Imagens</span>
              <Badge className="bg-orange-900/30 text-orange-300 font-normal text-sm">
                {String(operation.type || "Processamento")}
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {processed} de {total} processadas
              </span>
            </div>
            <div className="flex justify-end pr-1">
              <span className="text-2xl font-bold text-white">{percentage}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-orange-500 h-3 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>

          {operation.status === "failed" && operation.error && (
            <div className="p-4 bg-red-900/20 rounded-lg border border-red-600/30">
              <p className="text-red-300 font-medium">❌ Ocorreu um erro</p>
              <p className="text-red-200 text-sm mt-1">{String(operation.error)}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{successful}</div>
              <div className="text-xs text-gray-400">Sucessos</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">{failed}</div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-blue-400">{remaining}</div>
              <div className="text-xs text-gray-400">Restantes</div>
            </div>
          </div>

          {failed > 0 && errors.length > 0 && (
            <div className="space-y-3">
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => setShowDetails(!showDetails)}
                  className="bg-white border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white text-sm"
                >
                  {showDetails ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-2" /> Ocultar Detalhes
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-2" /> Mostrar Detalhes
                    </>
                  )}
                </Button>
              </div>

              {showDetails && (
                <div className="max-h-40 overflow-y-auto space-y-2 p-3 bg-gray-900/50 rounded-lg border border-gray-600">
                  <p className="text-red-300 font-medium text-sm mb-2">Detalhes dos Erros:</p>
                  {errors.map((error, index) => (
                    <div key={index} className="p-2 bg-red-900/20 rounded border border-red-600/30">
                      <p className="text-red-200 text-xs font-medium">
                        {error.productTitle} - Imagem {error.imageNumber}
                      </p>
                      <p className="text-red-100 text-xs mt-1">
                        Erro: {error.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3">
             {(operation.status === "processing" || operation.status === "paused") && (
                <Button
                    onClick={onCancelProcess}
                    className="bg-orange-600 hover:bg-red-600 text-white"
                >
                    Cancelar
                </Button>
             )}
            <Button
              onClick={onClose}
              className="bg-white border border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white"
            >
              {operation.status === "completed" || operation.status === "failed" || operation.status === "cancelled" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Modal de Seleção de Imagens para Remoção de Fundo
const ImageSelectionModal = ({ isOpen, onClose, onBack, images, onProceed, connection, scope }) => {
  const [selectedImages, setSelectedImages] = useState(new Set());
  const [groupedImages, setGroupedImages] = useState({});
  const [localImages, setLocalImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const PROXY_URL = "https://proxy-production-7ed5.up.railway.app";

  // Função auxiliar para fazer requisições GraphQL (usando useCallback)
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
  }, [PROXY_URL]);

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

  // Buscar imagens atualizadas SEMPRE que o modal abrir
  useEffect(() => {
    const fetchFreshImages = async () => {
      if (!isOpen || !connection || !connection.store_name || !connection.access_token) {
        setLocalImages(images);
        return;
      }
      
      setIsLoading(true);
      const cleanStore = connection.store_name.replace('.myshopify.com', '');
      
      try {
        console.log(`🔍 Buscando produtos da loja via GraphQL (escopo: ${scope})...`);
        
        const allImages = [];
        let hasNextPage = true;
        let cursor = null;
        let batchCount = 0;

        // Determinar quais produtos buscar baseado no escopo
        let productIdsToFetch = null;
        
        if (scope === 'selected' && images.length > 0) {
          productIdsToFetch = [...new Set(images.map(img => img.product_id))];
          console.log(`📦 Buscando ${productIdsToFetch.length} produtos específicos`);
        } else if (scope === 'collection' && images.length > 0) {
          productIdsToFetch = [...new Set(images.map(img => img.product_id))];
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
            
            // Se temos uma lista específica de produtos, filtrar
            if (productIdsToFetch && !productIdsToFetch.includes(productId)) {
              return;
            }

            const rawImages = product.images.edges.map((imageEdge, index) => ({
              id: parseInt(imageEdge.node.id.split('/').pop()),
              url: imageEdge.node.originalSrc || imageEdge.node.src || imageEdge.node.url,
              src: imageEdge.node.originalSrc || imageEdge.node.src || imageEdge.node.url,
              alt: imageEdge.node.altText || '',
              product_id: productId,
              product_title: product.title,
              product_handle: product.handle,
              position: index + 1
            }));

            const processedImages = reconstructOriginalImageUrls(rawImages);
            allImages.push(...processedImages);
          });

          hasNextPage = productsData.pageInfo.hasNextPage;
          cursor = productsData.pageInfo.endCursor;

          if (productIdsToFetch && allImages.length >= images.length) {
            hasNextPage = false;
          }

          if (hasNextPage) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }

        setLocalImages(allImages);
        console.log(`✅ Total de imagens carregadas via GraphQL: ${allImages.length}`);
        
      } catch (error) {
        console.error('Erro ao buscar produtos via GraphQL:', error);
        setLocalImages(images);
      } finally {
        setIsLoading(false);
      }
    };

    // Limpar seleção quando abrir
    if (isOpen) {
      setSelectedImages(new Set());
      fetchFreshImages();
    }
  }, [isOpen, connection, scope, images, makeGraphQLRequest]);

  // Agrupar imagens quando localImages mudar
  useEffect(() => {
    if (localImages.length > 0) {
      const grouped = localImages.reduce((acc, img) => {
        const productKey = img.product_id || 'unknown';
        if (!acc[productKey]) {
          acc[productKey] = {
            title: img.product_title || `Produto ${productKey}`,
            images: []
          };
        }
        acc[productKey].images.push(img);
        return acc;
      }, {});
      setGroupedImages(grouped);
    }
  }, [localImages]);

  const toggleImageSelection = (imageId) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const selectAllProduct = (productId) => {
    const productImages = groupedImages[productId]?.images || [];
    const allSelected = productImages.every(img => selectedImages.has(img.id));
    
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      productImages.forEach(img => {
        if (allSelected) {
          newSet.delete(img.id);
        } else {
          newSet.add(img.id);
        }
      });
      return newSet;
    });
  };

  const handleProceed = () => {
  const selectedImagesList = localImages.filter(img => selectedImages.has(img.id)); // ✅ CORREÇÃO: usar 'localImages' atualizado
  onProceed(selectedImagesList);
};

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <CardHeader className="border-b border-gray-700 flex-shrink-0 py-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-400" />
              <div>
                <span className="text-lg">Selecionar Imagens para Remoção de Fundo</span>
                <p className="text-xs font-normal text-gray-400 mt-0.5">
                  Clique nas imagens ou use os checkboxes para selecionar
                </p>
              </div>
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 hover:bg-white"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="flex-grow overflow-y-auto p-4">
  {isLoading ? (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      <span className="ml-3 text-gray-300">
        {scope === 'all' ? 'Carregando todas as imagens da loja...' : 'Carregando imagens atualizadas...'}
      </span>
    </div>
  ) : Object.keys(groupedImages).length === 0 ? (
    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
      <ImageIcon className="w-12 h-12 mb-4" />
      <p className="text-lg mb-2">Nenhuma imagem disponível</p>
      <p className="text-sm">As imagens aparecerão aqui após o processamento</p>
    </div>
  ) : (
    <div className="space-y-4">
      {Object.entries(groupedImages).map(([productId, product]) => {
              const productImages = product.images || [];
              const selectedCount = productImages.filter(img => selectedImages.has(img.id)).length;
              const allSelected = productImages.length > 0 && selectedCount === productImages.length;
              
              return (
                <div key={productId} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-white font-medium text-sm">
                        {product.title}
                      </h3>
                      <Badge className="bg-gray-700 text-gray-300 text-xs py-0.5 px-2">
                        {selectedCount}/{productImages.length} selecionadas
                      </Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectAllProduct(productId)}
                      className="border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white text-sm h-9 px-4"
                    >
                      {allSelected ? "Desmarcar todas" : "Selecionar todas"}
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2 p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                    {productImages.map((image, index) => {
                      const isSelected = selectedImages.has(image.id);
                      return (
                        <div
                          key={image.id}
                          className="relative group cursor-pointer"
                          onClick={() => toggleImageSelection(image.id)}
                        >
                          <div className={`relative overflow-hidden rounded border transition-all ${
                            isSelected 
                              ? 'border-blue-500 shadow-md shadow-blue-500/30' 
                              : 'border-gray-600 hover:border-gray-500'
                          }`}>
                            <img
                              src={image.url}
                              alt={`${product.title} - Imagem ${index + 1}`}
                              className={`w-full h-16 object-cover transition-all ${
                                isSelected ? 'opacity-100' : 'opacity-40 group-hover:opacity-60'
                              }`}
                            />
                            
                            {/* Checkbox */}
                            <div className="absolute top-1 right-1 z-10">
                              <div 
                                className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-all ${
                                  isSelected 
                                    ? 'bg-blue-500 border-blue-500' 
                                    : 'bg-gray-800/80 border-gray-400 group-hover:border-gray-300'
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleImageSelection(image.id);
                                }}
                              >
                                {isSelected && <Check className="w-3 h-3 text-white" />}
                              </div>
                            </div>
                            
                            {/* Número da posição */}
                            <div className="absolute bottom-1 left-1 z-10">
                              <Badge className={`text-[10px] px-1 py-0 ${
                                isSelected 
                                  ? 'bg-blue-600/90 text-white' 
                                  : 'bg-gray-800/80 text-gray-300'
                              }`}>
                                {image.position || index + 1}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
        
        <div className="border-t border-gray-700 p-3 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="text-gray-300 text-sm">
              <span className="font-medium text-white">{selectedImages.size}</span> imagens selecionadas
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={onClose}
                className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500 text-sm h-9 px-3"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleProceed}
                disabled={selectedImages.size === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed text-sm h-9 px-3"
              >
                Prosseguir ({selectedImages.size} imagens)
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

// Modal de Seleção de Cor de Fundo
const BackgroundColorModal = ({ isOpen, onBack, onProceed, onClose }) => {
  const [selectedColor, setSelectedColor] = useState("");

  const colorOptions = [
    { 
      id: 'transparent', 
      name: 'Transparente', 
      value: 'transparent', // Valor que será enviado
      bgClass: 'bg-gradient-to-br from-gray-500 via-gray-600 to-gray-500',
      borderClass: 'border-gray-500'
    },
    { 
      id: 'white', 
      name: 'Branco', 
      value: '#FFFFFF', // Valor correto com #
      bgClass: 'bg-white',
      borderClass: 'border-gray-300'
    },
    { 
      id: 'black', 
      name: 'Preto', 
      value: '#000000', // Valor correto com #
      bgClass: 'bg-black',
      borderClass: 'border-gray-700'
    }
  ];

  const handleProceed = () => {
    if (selectedColor) {
      const selected = colorOptions.find(opt => opt.id === selectedColor);
      console.log('Cor selecionada:', selected?.value); // Debug para verificar
      onProceed(selected?.value || 'transparent');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
        <CardHeader className="border-b border-gray-700">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-lg">
              Selecionar Cor de Fundo
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-white h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6 pb-4 space-y-6">
          <p className="text-gray-300 text-sm">
            Escolha a cor de fundo que será aplicada após remover o fundo original:
          </p>
          
          <div className="space-y-3">
            {colorOptions.map((option) => (
              <div
                key={option.id}
                onClick={() => setSelectedColor(option.id)}
                className={`flex items-center gap-4 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedColor === option.id
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-gray-600 hover:border-gray-500 bg-gray-900/30'
                }`}
              >
                <div className="relative">
                  <div 
                    className={`w-12 h-12 rounded-lg border-2 ${option.borderClass} ${option.bgClass} ${
                      option.id === 'transparent' ? 'relative overflow-hidden' : ''
                    }`}
                  >
                    {option.id === 'transparent' && (
                      <>
                        <div className="absolute inset-0 bg-gradient-to-r from-gray-400 via-gray-300 to-gray-400 opacity-50"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-full h-0.5 bg-red-500 rotate-45 absolute"></div>
                        </div>
                      </>
                    )}
                  </div>
                  {selectedColor === option.id && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <span className="text-white font-medium">{option.name}</span>
              </div>
            ))}
          </div>

          {/* Debug visual - remova em produção */}
          {selectedColor && (
            <div className="p-2 bg-gray-700 rounded text-xs text-gray-300">
              Debug: Cor selecionada = {colorOptions.find(opt => opt.id === selectedColor)?.value}
            </div>
          )}
        </CardContent>
        
        <div className="border-t border-gray-700 p-4">
          <div className="flex justify-between gap-2">
            <Button
              variant="outline"
              onClick={onBack}
              className="border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white text-sm h-9 px-4"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={onClose}
                className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500 text-sm h-9 px-3"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleProceed}
                disabled={!selectedColor}
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed text-sm h-9 px-3"
              >
                Prosseguir
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

// Modal de configuração Remove.bg
const RemoveBgConfigModal = ({ isOpen, onConfirm, onCancel, onBack }) => {
  const [apiToken, setApiToken] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(false);

  const validateToken = async () => {
    if (!apiToken.trim()) return;
    setIsValidating(true);
    try {
      const response = await fetch('https://api.remove.bg/v1.0/account', {
        headers: { 'X-Api-Key': apiToken.trim() }
      });
      setIsValid(response.ok);
    } catch (error) {
      setIsValid(false);
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirm = () => {
    if (isValid) onConfirm(apiToken.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            <Key className="w-6 h-6 text-blue-400" />
            Configuração Remove.bg
          </CardTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCancel}
            className="absolute top-3 right-3 text-gray-400 hover:text-white h-8 w-8"
          >
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-gray-300 text-sm">
            Para usar a remoção de fundo profissional, insira sua chave de API do Remove.bg
          </p>
          <div className="space-y-2">
            <Label className="text-white">Token de API Remove.bg</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Digite seu token de API..."
                value={apiToken}
                onChange={(e) => {
                  setApiToken(e.target.value);
                  setIsValid(false);
                }}
                className="bg-gray-900 border-gray-600 text-white flex-1"
              />
              <Button
                onClick={validateToken}
                disabled={!apiToken.trim() || isValidating}
                variant="outline"
                className="border-gray-400 text-slate-900 hover:bg-green-600 hover:text-white hover:border-green-500"
              >
                {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
              </Button>
            </div>
            {isValid && (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <Check className="w-4 h-4" />
                Token validado com sucesso!
              </div>
            )}
          </div>
          <div className="p-3 bg-blue-900/20 rounded-lg border border-blue-600/30">
            <p className="text-blue-300 text-sm">
              💡 Não possui uma conta? Crie gratuitamente em remove.bg e obtenha seu token de API.
            </p>
          </div>
          <div className="flex justify-between gap-3">
            <Button
              variant="outline"
              onClick={onBack}
              className="border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white text-sm h-9 px-4"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={onCancel}
                className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500"
              >
                Cancelar
              </Button>
              <Button onClick={handleConfirm} disabled={!isValid} className="bg-blue-600 hover:bg-blue-700 text-white">
                Iniciar Remoção
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Modal para inserir nova API key do Remove.bg
const ContinueRemoveBgModal = ({ isOpen, onContinue, onCancel, remainingImages }) => {
  const [newApiKey, setNewApiKey] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(false);

  const validateNewKey = async () => {
    if (!newApiKey.trim()) return;
    setIsValidating(true);
    try {
      const response = await fetch('https://api.remove.bg/v1.0/account', {
        headers: { 'X-Api-Key': newApiKey.trim() }
      });
      setIsValid(response.ok);
    } catch (error) {
      setIsValid(false);
    } finally {
      setIsValidating(false);
    }
  };

  const handleContinue = () => {
    if (isValid) {
      onContinue(newApiKey.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-85 flex items-center justify-center z-[70] p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-lg shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-400" />
            Créditos Remove.bg Esgotados
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-yellow-900/30 rounded-lg border border-yellow-600/50">
            <p className="text-yellow-300 font-medium mb-2">
              ⚠️ Créditos insuficientes detectados
            </p>
            <p className="text-yellow-100 text-sm leading-relaxed">
              Ainda restam <strong>{Number(remainingImages) || 0}</strong> imagens para processar. Insira uma nova chave de API para continuar de onde parou.
            </p>
          </div>
          <div className="space-y-2">
            <Label className="text-white font-medium">Nova chave de API Remove.bg</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Digite a nova chave de API..."
                value={newApiKey}
                onChange={(e) => {
                  setNewApiKey(e.target.value);
                  setIsValid(false);
                }}
                className="bg-gray-900 border-gray-600 text-white placeholder:text-gray-400 flex-1 focus:border-orange-500 focus:ring-orange-500"
              />
              <Button
                onClick={validateNewKey}
                disabled={!newApiKey.trim() || isValidating}
                variant="outline"
                className="border-gray-400 text-slate-900 hover:bg-green-600 hover:text-white hover:border-green-500 disabled:opacity-50"
              >
                {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
              </Button>
            </div>
            {isValid && (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <Check className="w-4 h-4" />
                Nova chave validada com sucesso!
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500 transition-all"
            >
              Cancelar Processo
            </Button>
            <Button
              onClick={handleContinue}
              disabled={!isValid}
              className="bg-orange-600 hover:bg-orange-700 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Continuar Processamento
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function AdvancedProcessingTab({ images: initialImages = [], connection, onOperationStart, onImageUpdate, scope = 'selected' }) {
  // Estado local para imagens atualizadas
  const [currentImages, setCurrentImages] = useState(initialImages);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentOperation, setCurrentOperation] = useState(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showImageSelectionModal, setShowImageSelectionModal] = useState(false);
  const [showBackgroundColorModal, setShowBackgroundColorModal] = useState(false);
  const [showRemoveBgModal, setShowRemoveBgModal] = useState(false);
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [selectedImagesForRemoval, setSelectedImagesForRemoval] = useState([]);
  const [selectedBackgroundColor, setSelectedBackgroundColor] = useState('transparent');
  
  const operationRef = useRef(currentOperation);
  useEffect(() => {
    operationRef.current = currentOperation;
  }, [currentOperation]);

  // Atualizar imagens quando o cache mudar
  const handleCacheUpdate = useCallback((updatedProducts) => {
    if (!updatedProducts || updatedProducts.length === 0) return;
    
    // Criar um mapa de produtos atualizados
    const updateMap = new Map(updatedProducts.map(p => [String(p.id), p]));
    
    setCurrentImages(prevImages => {
      return prevImages.map(img => {
        const productId = String(img.product_id);
        const updatedProduct = updateMap.get(productId);
        
        if (updatedProduct && updatedProduct.images) {
          // Encontrar a imagem atualizada correspondente
          const updatedImage = updatedProduct.images.find(
            updImg => updImg.position === img.position
          );
          
          if (updatedImage) {
            return {
              ...img,
              id: updatedImage.id,
              url: updatedImage.src || updatedImage.url,
              src: updatedImage.src,
              needs_refresh: false
            };
          }
        }
        return img;
      });
    });
  }, []);

  // Inscrever-se no cache service
  useImageCache(handleCacheUpdate);

  // Conectar WebSocket e escutar atualizações
  useEffect(() => {
    // Conectar WebSocket
    wsService.connect();
    
    // Escutar atualizações via WebSocket
    const unsubscribe = wsService.subscribe((data) => {
      if (data.type === 'image_update' && data.product_ids && connection) {
        // Buscar imagens atualizadas quando receber notificação
        imageCacheService.fetchUpdatedImages(data.product_ids, connection)
          .then(updatedProducts => {
            if (updatedProducts) {
              imageCacheService.updateLocalCache(updatedProducts);
            }
          });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [connection]);

  // Atualizar quando receber novas props
  useEffect(() => {
    setCurrentImages(initialImages);
  }, [initialImages]);

  const translateErrorMessage = (message) => {
    const lowerMessage = String(message).toLowerCase();
    if (lowerMessage.includes("could not identify foreground")) {
      return "O Remove.bg não conseguiu identificar um objeto principal na imagem para isolar do fundo.";
    }
    return message;
  };

  const processBackgroundRemoval = async (apiToken, imagesToProcess, backgroundColor) => {
  setIsProcessing(true);
  if (!operationRef.current || operationRef.current.status !== 'paused') {
    const newOperation = {
      id: `remove-bg-${Date.now()}`,
      type: "Remoção de Fundo",
      status: "processing",
      progress: {
        total: imagesToProcess.length,
        processed: 0,
        successful: 0,
        failed: 0,
        remaining: imagesToProcess.length
      },
      errors: []
    };
    setCurrentOperation(newOperation);
  } else {
    setCurrentOperation(prev => ({ ...prev, status: 'processing' }));
  }
  setShowProgressModal(true);
  setShowRemoveBgModal(false);

  for (let index = 0; index < imagesToProcess.length; index++) {
    if (operationRef.current?.status === 'cancelled') {
      console.log("Processo cancelado pelo usuário.");
      break; 
    }

    const image = imagesToProcess[index];
    try {
      const options = {
        api_token: apiToken,
        size: "auto",
        type: "product"
      };

      // Normaliza a cor e monta o parâmetro que a API do remove.bg espera.
      // remove o '#' se houver e converte para maiúsculas (ex: '#ffffff' -> 'FFFFFF')
      if (backgroundColor === 'transparent') {
        options.format = "png";
        // Não adiciona bg_color para manter transparente
      } else {
        // Caso o usuário escolha por exemplo '#FFFFFF' ou 'white', tentamos normalizar:
        let normalized = String(backgroundColor || '').trim();

        // Se vier como hex com '#', remove o '#'
        if (normalized.startsWith('#')) {
          normalized = normalized.slice(1);
        }

        // Se for um nome (ex: 'white' ou 'black') deixamos como está,
        // pois a API também aceita nomes de cor em muitos casos.
        // Mas para hex preferimos em maiúsculas sem '#'
        // Detecta se é hex (3 ou 6 chars, caracteres hex)
        if (/^[0-9a-fA-F]{3}$/.test(normalized) || /^[0-9a-fA-F]{6}$/.test(normalized)) {
          normalized = normalized.toUpperCase();
        }

        options.format = "jpg";
        // usa a chave 'bg_color' que é a chave suportada por integrações compatíveis com remove.bg
        options.bg_color = normalized;
      }

      // DEBUG: logue as opções que foram enviadas (remova/ajuste em produção)
      console.log('Remove.bg options ->', JSON.stringify(options));

      const payload = {
        connection: {
          store_name: connection.store_name,
          access_token: connection.access_token
        },
        image: {
          id: String(image.id),
          url: image.url,
          product_id: String(image.product_id),
          product_title: image.product_title || `produto-${image.id}`,
          position: image.position
        },
        options: options
      };

      const result = await processImagesCutout(payload);

      if (result && result.data && result.data.success) {
        setCurrentOperation(prev => prev && {
          ...prev,
          progress: {
            ...prev.progress,
            processed: prev.progress.processed + 1,
            successful: prev.progress.successful + 1,
            remaining: prev.progress.remaining - 1,
          }
        });
        
        if (onImageUpdate && result.data.new_image) {
          onImageUpdate(image.id, {
            id: result.data.new_image.id,
            url: result.data.new_image.url,
            src: result.data.new_image.src,
            needs_refresh: true
          });
        }
      } else {
        let errorMessage = 'Erro desconhecido no processamento';
        try {
          if (result && typeof result === 'object') {
            if (result.data && typeof result.data.message === 'string') {
              errorMessage = result.data.message;
            } else if (typeof result.message === 'string') {
              errorMessage = result.message;
            } else if (typeof result.error === 'string') {
              errorMessage = result.error;
            }
          } else if (typeof result === 'string') {
            errorMessage = result;
          }
        } catch (parseError) {
          console.error('Erro ao processar resposta:', parseError);
        }

        console.error(`Falha ao processar imagem ${image.id}: ${errorMessage}`);
        const lowerErrorMessage = String(errorMessage).toLowerCase();

        if (lowerErrorMessage.includes('créditos') || lowerErrorMessage.includes('credits') || lowerErrorMessage.includes('insufficient') || lowerErrorMessage.includes('limit exceeded')) {
          setCurrentOperation(prev => prev && { ...prev, status: "paused" });
          setShowContinueModal(true);
          return;
        }

        setCurrentOperation(prev => prev && {
          ...prev,
          progress: {
            ...prev.progress,
            processed: prev.progress.processed + 1,
            failed: prev.progress.failed + 1,
            remaining: prev.progress.remaining - 1,
          },
          errors: [
            ...prev.errors,
            {
              productTitle: image.product_title || `Produto ${image.product_id}`,
              imageNumber: image.position || index + 1,
              message: translateErrorMessage(errorMessage)
            }
          ]
        });
      }
    } catch (networkError) {
      console.error(`Falha de rede ao processar imagem ${image.id}:`, networkError);
      setCurrentOperation(prev => prev && {
        ...prev,
        progress: {
          ...prev.progress,
          processed: prev.progress.processed + 1,
          failed: prev.progress.failed + 1,
          remaining: prev.progress.remaining - 1,
        },
        errors: [
          ...prev.errors,
          {
            productTitle: image.product_title || `Produto ${image.product_id}`,
            imageNumber: image.position || index + 1,
            message: 'Erro de conexão com o servidor.'
          }
        ]
      });
    }
  }

setCurrentOperation(prev => {
  if (!prev) return null;
  if (prev.status === 'processing') {
    if (prev.progress.successful > 0) {
      imageCacheService.handleImageUpdate(`remove-bg-${Date.now()}`, connection);
    }
    return { ...prev, status: "completed" };
  }
  if (prev.status === 'cancelled') return { ...prev, error: "Processo cancelado pelo usuário." };
  return prev;
});
setIsProcessing(false);
};

  const handleBackgroundRemoval = () => {
    if (currentImages.length === 0) {
      return;
    }
    setShowImageSelectionModal(true);
  };

  const handleImageSelectionProceed = (selectedImages) => {
    setSelectedImagesForRemoval(selectedImages);
    setShowImageSelectionModal(false);
    setShowBackgroundColorModal(true);
  };

  const handleColorSelectionProceed = (color) => {
    console.log('Cor recebida no componente principal:', color); // Debug
    setSelectedBackgroundColor(color);
    setShowBackgroundColorModal(false);
    setShowRemoveBgModal(true);
  };

  const confirmAndStartBackgroundRemoval = (apiToken) => {
    processBackgroundRemoval(apiToken, selectedImagesForRemoval, selectedBackgroundColor);
  };
  
  const handleCancelProcess = () => {
      if (operationRef.current) {
          setCurrentOperation(prev => ({...prev, status: 'cancelled'}));
      }
      setIsProcessing(false);
      setShowProgressModal(false);
  };

  const handleContinueWithNewKey = (newApiKey) => {
    setShowContinueModal(false);
    if (currentOperation) {
      const remainingImages = selectedImagesForRemoval.slice(currentOperation.progress.processed);
      // IMPORTANTE: Passa também a cor selecionada anteriormente
      processBackgroundRemoval(newApiKey, remainingImages, selectedBackgroundColor);
    }
  };

  const closeAllModals = () => {
    setShowImageSelectionModal(false);
    setShowBackgroundColorModal(false);
    setShowRemoveBgModal(false);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-red-900/20 border border-red-700/60">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-red-300 font-medium text-lg mb-2">Operações Irreversíveis</h4>
              <p className="text-red-200 text-sm leading-relaxed">
                Estas ações modificam permanentemente as imagens na sua loja. <strong>Recomendamos backup antes.</strong>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gray-800 border border-gray-700 hover:border-indigo-500 transition-colors duration-300">
        <CardHeader className="pb-4">
          <CardTitle className="text-white flex items-center gap-3 text-lg">
            <Wand2 className="w-6 h-6 text-indigo-400" />
            <div>
              <span className="text-white font-semibold">Remover Fundo</span>
              <div className="flex items-center gap-2 mt-1">
                <Badge className="bg-indigo-500/20 text-indigo-200 text-xs px-2 py-0.5">Remove.bg API</Badge>
                <Badge className="bg-purple-500/20 text-purple-200 text-xs px-2 py-0.5">Qualidade Pro</Badge>
              </div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-300 text-sm leading-relaxed">
            Remoção automática de fundo usando a API profissional Remove.bg com qualidade premium.
          </p>
          <div className="flex items-center gap-2 text-gray-300 text-sm">
            <Check className="w-4 h-4 text-green-500" />
            <span>Processamento inteligente de produtos</span>
          </div>
          <Button
            onClick={handleBackgroundRemoval}
            disabled={isProcessing || currentImages.length === 0}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 transition-colors duration-300"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processando...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" /> Configurar Remoção
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <ImageSelectionModal
        isOpen={showImageSelectionModal}
        onClose={closeAllModals}
        onBack={() => setShowImageSelectionModal(false)}
        images={currentImages}
        onProceed={handleImageSelectionProceed}
        connection={connection}
        scope={scope}
      />
      <BackgroundColorModal
        isOpen={showBackgroundColorModal}
        onBack={() => {
          setShowBackgroundColorModal(false);
          setShowImageSelectionModal(true);
        }}
        onProceed={handleColorSelectionProceed}
        onClose={closeAllModals}
      />
      <RemoveBgConfigModal
        isOpen={showRemoveBgModal}
        onConfirm={confirmAndStartBackgroundRemoval}
        onCancel={closeAllModals}
        onBack={() => {
          setShowRemoveBgModal(false);
          setShowBackgroundColorModal(true);
        }}
      />
      <ContinueRemoveBgModal
        isOpen={showContinueModal}
        onContinue={handleContinueWithNewKey}
        onCancel={() => setShowContinueModal(false)}
        remainingImages={currentOperation?.progress?.remaining || 0}
      />
      <UnifiedProgressModal
        operation={currentOperation}
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        onCancelProcess={handleCancelProcess}
      />
    </div>
  );
}
