import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Package } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Componente de imagem COMPLETAMENTE REFEITO
const ProductImage = memo(({ product, className = "w-12 h-12" }) => {
  const [imageUrl, setImageUrl] = useState(null);
  const [hasTriedAllSources, setHasTriedAllSources] = useState(false);
  
  useEffect(() => {
    // Lista de TODAS as possíveis fontes de imagem em ordem de prioridade
    const imageSources = [];
    
    // 1. Featured image (todas as variações)
    if (product.featured_image) {
      if (product.featured_image.url) imageSources.push(product.featured_image.url);
      if (product.featured_image.src) imageSources.push(product.featured_image.src);
      if (product.featured_image.originalUrl) imageSources.push(product.featured_image.originalUrl);
      if (product.featured_image.originalSrc) imageSources.push(product.featured_image.originalSrc);
      if (product.featured_image.reconstructedUrl) imageSources.push(product.featured_image.reconstructedUrl);
    }
    
    // 2. Primeira imagem do array images
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      const firstImage = product.images[0];
      if (firstImage.url) imageSources.push(firstImage.url);
      if (firstImage.src) imageSources.push(firstImage.src);
      if (firstImage.originalUrl) imageSources.push(firstImage.originalUrl);
      if (firstImage.originalSrc) imageSources.push(firstImage.originalSrc);
      if (firstImage.reconstructedUrl) imageSources.push(firstImage.reconstructedUrl);
    }
    
    // 3. Todas as outras imagens do array (caso a primeira falhe)
    if (product.images && Array.isArray(product.images)) {
      product.images.forEach(img => {
        if (img.url && !imageSources.includes(img.url)) imageSources.push(img.url);
        if (img.src && !imageSources.includes(img.src)) imageSources.push(img.src);
      });
    }
    
    // 4. Image legacy
    if (product.image) {
      if (product.image.src) imageSources.push(product.image.src);
      if (product.image.url) imageSources.push(product.image.url);
    }
    
    // 5. Imagem da primeira variante
    if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      product.variants.forEach(variant => {
        if (variant.image) {
          if (variant.image.url) imageSources.push(variant.image.url);
          if (variant.image.src) imageSources.push(variant.image.src);
        }
      });
    }
    
    // Remover duplicatas e URLs vazias
    const uniqueSources = [...new Set(imageSources)].filter(url => url && url.trim() !== '');
    
    if (uniqueSources.length === 0) {
      setHasTriedAllSources(true);
      return;
    }
    
    // Tentar carregar a primeira imagem válida
    let currentIndex = 0;
    
    const tryNextImage = () => {
      if (currentIndex >= uniqueSources.length) {
        setHasTriedAllSources(true);
        return;
      }
      
      const testUrl = uniqueSources[currentIndex];
      const img = new Image();
      
      img.onload = () => {
        // Sucesso! Usar esta imagem
        setImageUrl(testUrl);
      };
      
      img.onerror = () => {
        // Falhou, tentar a próxima
        currentIndex++;
        tryNextImage();
      };
      
      // Timeout de 3 segundos por imagem
      const timeout = setTimeout(() => {
        currentIndex++;
        tryNextImage();
      }, 3000);
      
      img.src = testUrl;
      
      // Limpar timeout se carregar com sucesso
      img.onload = () => {
        clearTimeout(timeout);
        setImageUrl(testUrl);
      };
    };
    
    // Iniciar tentativa de carregamento
    tryNextImage();
    
  }, [product]);
  
  // Se temos uma URL válida, mostrar a imagem
  if (imageUrl) {
    return (
      <div className={`${className} bg-gray-700 rounded overflow-hidden border border-gray-700`}>
        <img 
          src={imageUrl}
          alt={product.title || 'Produto'}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            // Se falhar após carregar, mostrar placeholder
            e.target.style.display = 'none';
            e.target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center"><svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg></div>';
          }}
        />
      </div>
    );
  }
  
  // Placeholder enquanto carrega ou se não encontrou imagem
  return (
    <div className={`${className} bg-gray-700 rounded flex items-center justify-center border border-gray-700`}>
      {hasTriedAllSources ? (
        <Package className="w-6 h-6 text-gray-400" />
      ) : (
        <div className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin" />
      )}
    </div>
  );
});

// Componente de linha otimizado
const ProductRow = memo(({ 
  product, 
  isSelected, 
  onToggle, 
  isVisible 
}) => {
  const formatPrice = useCallback((price) => {
    return new Intl.NumberFormat('pt-BR', { 
      style: 'currency', 
      currency: 'BRL' 
    }).format(parseFloat(price) || 0);
  }, []);

  const getTotalStock = useCallback((variants) => {
    return variants?.reduce((total, variant) => {
      return total + (parseInt(variant.inventory_quantity) || 0);
    }, 0) || 0;
  }, []);

  const getStatusBadge = useCallback((status) => {
    const colors = {
      ATIVO: "bg-green-900 text-green-300 border-green-600",
      active: "bg-green-900 text-green-300 border-green-600",
      RASCUNHO: "bg-yellow-900 text-yellow-300 border-yellow-600",
      draft: "bg-yellow-900 text-yellow-300 border-yellow-600",
      ARQUIVADO: "bg-gray-700 text-gray-300 border-gray-500",
      archived: "bg-gray-700 text-gray-300 border-gray-500",
    };
    
    const labels = {
      ATIVO: "Ativo",
      active: "Ativo",
      RASCUNHO: "Rascunho",
      draft: "Rascunho", 
      ARQUIVADO: "Arquivado",
      archived: "Arquivado"
    };

    return (
      <Badge className={`${colors[status] || 'bg-gray-700 text-gray-300 border-gray-500'} border`}>
        {labels[status] || status}
      </Badge>
    );
  }, []);

  if (!isVisible) {
    return (
      <TableRow className="border-gray-800" style={{ height: '73px' }}>
        <TableCell colSpan={8}>&nbsp;</TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow
      className={`border-gray-800 hover:bg-gray-800 cursor-pointer transition-colors ${
        isSelected ? 'bg-orange-900/20' : ''
      }`}
      onClick={() => onToggle(product.id, !isSelected)}
    >
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onToggle(product.id, checked)}
          className="border-gray-600"
        />
      </TableCell>
      
      <TableCell>
        <ProductImage product={product} className="w-12 h-12" />
      </TableCell>
      
      <TableCell>
        <div className="space-y-1">
          <div className="font-medium text-white line-clamp-2">
            {product.title}
          </div>
          <div className="text-sm text-gray-400">
            {product.vendor || 'Sem fornecedor'}
          </div>
        </div>
      </TableCell>
      
      <TableCell>
        {getStatusBadge(product.status)}
      </TableCell>
      
      <TableCell className="text-center">
        <span className={`font-medium ${
          getTotalStock(product.variants) > 0 ? 'text-green-400' : 'text-red-400'
        }`}>
          {getTotalStock(product.variants)}
        </span>
      </TableCell>
      
      <TableCell>
        <div className="font-medium text-green-400">
          {formatPrice(product.variants?.[0]?.price || 0)}
        </div>
        {product.variants?.[0]?.compare_at_price && (
          <div className="text-sm text-gray-400 line-through">
            {formatPrice(product.variants[0].compare_at_price)}
          </div>
        )}
      </TableCell>
      
      <TableCell className="text-center">
        <Badge variant="outline" className="border-gray-600 text-gray-300">
          {product.variants?.length || 0}
        </Badge>
      </TableCell>
      
      <TableCell>
        <span className="text-sm text-gray-400">
          {product.product_type || 'Sem tipo'}
        </span>
      </TableCell>
    </TableRow>
  );
});

export default function ProductTable({ 
  products, 
  selectedProducts, 
  setSelectedProducts, 
  onProductSelection 
}) {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 30 });
  const containerRef = useRef(null);
  const scrollTimeoutRef = useRef(null);
  const [, forceUpdate] = useState({});
  
  const ROW_HEIGHT = 73;
  const BUFFER_SIZE = 10;
  const CONTAINER_HEIGHT = 600;
  const visibleRows = Math.ceil(CONTAINER_HEIGHT / ROW_HEIGHT);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const newScrollTop = container.scrollTop;
    
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    scrollTimeoutRef.current = setTimeout(() => {
      const firstVisibleRow = Math.floor(newScrollTop / ROW_HEIGHT);
      const lastVisibleRow = firstVisibleRow + visibleRows;
      
      const start = Math.max(0, firstVisibleRow - BUFFER_SIZE);
      const end = Math.min(products.length, lastVisibleRow + BUFFER_SIZE);
      
      setVisibleRange({ start, end });
    }, 10);
  }, [products.length, visibleRows]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [handleScroll]);

  useEffect(() => {
    setVisibleRange({ start: 0, end: Math.min(30, products.length) });
  }, [products]);

  useEffect(() => {
    const handleImagesUpdate = () => {
      console.log('📸 ProductTable: Detectada atualização de imagens');
      forceUpdate({});
    };
    
    window.addEventListener('imagesDataUpdated', handleImagesUpdate);
    window.addEventListener('productsUpdated', handleImagesUpdate);
    
    return () => {
      window.removeEventListener('imagesDataUpdated', handleImagesUpdate);
      window.removeEventListener('productsUpdated', handleImagesUpdate);
    };
  }, []);

  const handleSelectAll = useCallback((checked) => {
    if (checked) {
      products.forEach(product => {
        if (!selectedProducts.includes(product.id)) {
          onProductSelection(product.id, true);
        }
      });
    } else {
      products.forEach(product => {
        if (selectedProducts.includes(product.id)) {
          onProductSelection(product.id, false);
        }
      });
    }
  }, [products, selectedProducts, onProductSelection]);

  const handleRowSelect = useCallback((productId, checked) => {
    if (onProductSelection) {
      onProductSelection(productId, checked);
    } else {
      if (checked) {
        setSelectedProducts([...selectedProducts, productId]);
      } else {
        setSelectedProducts(selectedProducts.filter(id => id !== productId));
      }
    }
  }, [onProductSelection, selectedProducts, setSelectedProducts]);

  if (products.length === 0) {
    return (
      <Card className="bg-gray-900 border-gray-800">
        <CardContent className="text-center py-12 text-gray-400">
          <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg mb-2">Nenhum produto encontrado</p>
          <p className="text-sm">Tente ajustar os filtros de busca</p>
        </CardContent>
      </Card>
    );
  }

  const visibleProducts = products.map((product, index) => ({
    ...product,
    _index: index,
    _isVisible: index >= visibleRange.start && index < visibleRange.end
  }));

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardContent className="p-0">
        <div 
          ref={containerRef}
          className="overflow-auto"
          style={{ maxHeight: `${CONTAINER_HEIGHT}px` }}
        >
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-gray-900">
              <TableRow className="border-gray-800 hover:bg-gray-800">
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedProducts.length === products.length && products.length > 0}
                    onCheckedChange={handleSelectAll}
                    className="border-gray-600"
                  />
                </TableHead>
                <TableHead className="w-20">Imagem</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Estoque</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Variantes</TableHead>
                <TableHead>Tipo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleProducts.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  isSelected={selectedProducts.includes(product.id)}
                  onToggle={handleRowSelect}
                  isVisible={product._isVisible}
                />
              ))}
            </TableBody>
          </Table>
        </div>
        
        {products.length > visibleRows && (
          <div className="px-4 py-2 bg-gray-800 border-t border-gray-700 text-center text-sm text-gray-400">
            Mostrando {visibleRange.start + 1} - {Math.min(visibleRange.end, products.length)} de {products.length} produtos
          </div>
        )}
      </CardContent>
    </Card>
  );
}