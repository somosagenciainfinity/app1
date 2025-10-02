import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Target, 
  List,
  Package
} from "lucide-react";

export default function GlobalImageFilters({ 
  filters, 
  onFiltersChange, 
  allProducts, 
  allCollections, 
  imageCount,
  title = "Escopo das Imagens",
  titleIcon: TitleIcon = Target
}) {
  const [selectedProductsFromProductsPage, setSelectedProductsFromProductsPage] = useState([]);

  // ✅ DETECTAR PRODUTOS SELECIONADOS SEM FORÇAR MUDANÇA DE ESCOPO
  useEffect(() => {
    const updateSelectedProducts = () => {
      const selectedIds = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
      setSelectedProductsFromProductsPage(selectedIds);
      
      // ✅ CORREÇÃO: APENAS ATUALIZAR A LISTA, SEM FORÇAR MUDANÇA DE ESCOPO
      // Só atualizar os selectedProducts se o usuário já estiver no escopo "selected"
      if (filters.scope === "selected" && JSON.stringify(filters.selectedProducts) !== JSON.stringify(selectedIds)) {
        onFiltersChange({
          ...filters,
          selectedProducts: selectedIds
        });
      }
    };

    updateSelectedProducts();

    const handleSelectionChange = () => {
      updateSelectedProducts();
    };

    window.addEventListener('productsSelectionChanged', handleSelectionChange);
    
    return () => {
      window.removeEventListener('productsSelectionChanged', handleSelectionChange);
    };
  }, [filters, onFiltersChange]);

  const scopeOptions = [
    { id: "all", label: "Todos os Produtos", icon: Users, description: "Todas as imagens da loja" },
    { id: "selected", label: "Produtos Selecionados", icon: Target, description: "Imagens de produtos específicos" },
    { id: "collection", label: "Por Coleção", icon: List, description: "Imagens de uma coleção" }
  ];

  // ✅ PERMITIR TROCAR DE ESCOPO SEMPRE (sem auto-seleção forçada)
  const handleScopeChange = (newScope) => {
    const newFilters = { 
      ...filters, 
      scope: newScope,
      selectedProducts: newScope === "selected" ? selectedProductsFromProductsPage : [],
      selectedCollection: newScope === "collection" ? filters.selectedCollection : null
    };
    onFiltersChange(newFilters);
  };

  return (
    <Card className="bg-gray-900 border-gray-700">
      <CardHeader className="pb-4">
        <CardTitle className="text-white flex items-center gap-2">
          <TitleIcon className="w-5 h-5 text-orange-400" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Scope Selection */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {scopeOptions.map(option => {
              const Icon = option.icon;
              const isActive = filters.scope === option.id;
              
              return (
                <button
                  key={option.id}
                  onClick={() => handleScopeChange(option.id)}
                  className={`p-4 rounded-lg border-2 transition-all text-center ${
                    isActive
                      ? "border-orange-500 bg-orange-500/10 text-white"
                      : "border-gray-600 bg-gray-800 text-gray-300 hover:border-gray-500"
                  }`}
                >
                  <div className="flex items-center justify-center gap-3 mb-2">
                    <Icon className={`w-5 h-5 ${isActive ? "text-orange-400" : "text-gray-400"}`} />
                    <span className="font-medium">{option.label}</span>
                  </div>
                  <p className="text-sm text-gray-400">{option.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collection Selector */}
        {filters.scope === "collection" && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Selecionar Coleção</label>
            <Select 
              value={filters.selectedCollection?.toString() || ""} 
              onValueChange={(value) => onFiltersChange({
                ...filters,
                selectedCollection: value ? parseInt(value) : null
              })}
            >
              <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                <SelectValue placeholder="Escolha uma coleção..." />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                {allCollections
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map(collection => (
                    <SelectItem key={collection.id} value={collection.id.toString()} className="text-white">
                      {collection.title} ({collection.products_count || 0} produtos)
                    </SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Produtos Selecionados */}
        {filters.scope === "selected" && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Produtos Selecionados ({selectedProductsFromProductsPage.length})
            </label>
            
            {selectedProductsFromProductsPage.length === 0 ? (
              <div className="p-4 bg-blue-900/20 rounded-lg border border-blue-600/30 text-center">
                <Package className="w-12 h-12 mx-auto mb-3 text-blue-400" />
                <p className="text-blue-300 font-medium mb-2">
                  Selecione produtos na aba Produtos para continuar
                </p>
                <p className="text-blue-200 text-sm">
                  Vá para a aba "Produtos" e selecione os produtos desejados
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-green-900/20 rounded-lg border border-green-600/30">
                  <p className="text-green-300 text-sm font-medium">
                    ✅ {selectedProductsFromProductsPage.length} produtos selecionados
                  </p>
                  <p className="text-green-200 text-xs mt-1">
                    Produtos selecionados na aba "Produtos" foram detectados automaticamente
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {selectedProductsFromProductsPage.slice(0, 10).map(productId => {
                    const product = allProducts.find(p => p.id === productId);
                    return product ? (
                      <Badge 
                        key={productId}
                        className="bg-blue-900/30 text-blue-300 border border-blue-600/30 text-xs"
                      >
                        {product.title.length > 30 ? product.title.substring(0, 30) + '...' : product.title}
                      </Badge>
                    ) : null;
                  })}
                  {selectedProductsFromProductsPage.length > 10 && (
                    <Badge className="bg-gray-700 text-gray-300 border border-gray-600 text-xs">
                      +{selectedProductsFromProductsPage.length - 10} mais
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Badge de contagem */}
        <div className="flex justify-center">
          <Badge className="bg-orange-900/30 text-orange-300 border border-orange-600/30">
            {imageCount.toLocaleString()} imagens filtradas
          </Badge>
        </div>

      </CardContent>
    </Card>
  );
}