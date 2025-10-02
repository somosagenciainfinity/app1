import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Filter, 
  AlertCircle, 
  ImageOff, 
  Maximize2, 
  RotateCw,
  X
} from "lucide-react";

export default function ImageFilters({ onFilterChange }) {
  const [filters, setFilters] = useState({
    searchTerm: "",
    missingAltText: false,
    orphanImages: false,
    largeImages: false,
    orientation: "all"
  });

  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  const updateFilters = (newFilters) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);
    
    // Count active filters
    const count = Object.entries(updated).filter(([key, value]) => {
      if (key === "searchTerm") return value.trim().length > 0;
      if (key === "orientation") return value !== "all";
      return value === true;
    }).length;
    
    setActiveFiltersCount(count);
    onFilterChange(updated);
  };

  const clearAllFilters = () => {
    const clearedFilters = {
      searchTerm: "",
      missingAltText: false,
      orphanImages: false,
      largeImages: false,
      orientation: "all"
    };
    updateFilters(clearedFilters);
  };

  const quickFilters = [
    {
      key: "missingAltText",
      label: "Sem Alt-Text",
      icon: AlertCircle,
      color: "text-red-400",
      description: "Imagens sem texto alternativo"
    },
    {
      key: "orphanImages",
      label: "Imagens Órfãs",
      icon: ImageOff,
      color: "text-yellow-400",
      description: "Não associadas a variantes"
    },
    {
      key: "largeImages",
      label: "Imagens Grandes",
      icon: Maximize2,
      color: "text-blue-400",
      description: "Maiores que 2000px"
    }
  ];

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardContent className="p-6">
        
        {/* Search Bar */}
        <div className="flex gap-4 items-center mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Buscar por produto, handle ou alt-text..."
              value={filters.searchTerm}
              onChange={(e) => updateFilters({ searchTerm: e.target.value })}
              className="pl-10 bg-gray-800 border-gray-700 text-white"
            />
          </div>
          
          <Select 
            value={filters.orientation} 
            onValueChange={(value) => updateFilters({ orientation: value })}
          >
            <SelectTrigger className="w-48 bg-gray-800 border-gray-700">
              <SelectValue placeholder="Orientação" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todas as orientações</SelectItem>
              <SelectItem value="landscape">Paisagem</SelectItem>
              <SelectItem value="portrait">Retrato</SelectItem>
              <SelectItem value="square">Quadrada</SelectItem>
            </SelectContent>
          </Select>

          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="text-gray-400 hover:text-red-400 hover:bg-red-950/20"
            >
              <X className="w-4 h-4 mr-2" />
              Limpar ({activeFiltersCount})
            </Button>
          )}
        </div>

        {/* Quick Filters */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-400">Filtros Rápidos</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickFilters.map((filter) => (
              <div
                key={filter.key}
                onClick={() => updateFilters({ [filter.key]: !filters[filter.key] })}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-orange-500/50 ${
                  filters[filter.key]
                    ? "border-orange-500 bg-orange-500/10"
                    : "border-gray-700 bg-gray-800 hover:bg-gray-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <filter.icon className={`w-5 h-5 ${filters[filter.key] ? "text-orange-400" : filter.color}`} />
                  <div className="flex-1">
                    <p className={`font-medium ${filters[filter.key] ? "text-orange-300" : "text-white"}`}>
                      {filter.label}
                    </p>
                    <p className="text-xs text-gray-400">{filter.description}</p>
                  </div>
                  {filters[filter.key] && (
                    <Badge className="bg-orange-600 text-white">Ativo</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Filters Summary */}
        {activeFiltersCount > 0 && (
          <div className="mt-4 p-3 bg-gray-800 rounded-lg border border-orange-500/30">
            <div className="flex items-center justify-between">
              <span className="text-sm text-orange-300">
                {activeFiltersCount} filtro{activeFiltersCount > 1 ? 's' : ''} ativo{activeFiltersCount > 1 ? 's' : ''}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="text-orange-400 hover:text-orange-300"
              >
                Remover todos
              </Button>
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
}