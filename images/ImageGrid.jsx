import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  ImageIcon, 
  AlertCircle, 
  ExternalLink, 
  Star, 
  Layers, 
  Eye,
  ChevronDown
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ImageGrid({ images, selectedImages, onImageSelection, onBulkSelection }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [imagesPerPage] = useState(24);
  const [viewMode, setViewMode] = useState("grid"); // grid, list
  const [previewImage, setPreviewImage] = useState(null);

  const paginatedImages = images.slice((currentPage - 1) * imagesPerPage, currentPage * imagesPerPage);
  const totalPages = Math.ceil(images.length / imagesPerPage);

  const handleSelectAll = () => {
    const allSelected = paginatedImages.every(img => selectedImages.includes(img.id));
    if (allSelected) {
      // Deselect all from current page
      paginatedImages.forEach(img => {
        if (selectedImages.includes(img.id)) {
          onImageSelection(img.id, false);
        }
      });
    } else {
      // Select all from current page
      paginatedImages.forEach(img => {
        if (!selectedImages.includes(img.id)) {
          onImageSelection(img.id, true);
        }
      });
    }
  };

  const ImageCard = ({ image }) => {
    const isSelected = selectedImages.includes(image.id);
    const hasIssues = !image.has_alt_text || image.variant_associations.length === 0;
    
    return (
      <Card className={`bg-gray-800 border-gray-700 hover:border-orange-500/50 transition-all ${
        isSelected ? "border-orange-500 bg-orange-500/10" : ""
      }`}>
        <CardContent className="p-3">
          
          {/* Image Container */}
          <div className="relative group">
            <div className="aspect-square bg-gray-700 rounded-lg overflow-hidden mb-3">
              <img
                src={image.url}
                alt={image.alt || image.product_title}
                className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                onClick={() => setPreviewImage(image)}
              />
            </div>
            
            {/* Overlay Actions */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPreviewImage(image)}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30"
              >
                <Eye className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => window.open(image.url, '_blank')}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30"
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>

            {/* Selection Checkbox */}
            <div className="absolute top-2 left-2">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) => onImageSelection(image.id, checked)}
                className="bg-white/20 backdrop-blur-sm"
              />
            </div>

            {/* Badges */}
            <div className="absolute top-2 right-2 flex flex-col gap-1">
              {image.is_featured && (
                <Badge className="bg-yellow-600 text-white px-1 py-0 text-xs">
                  <Star className="w-3 h-3" />
                </Badge>
              )}
              {hasIssues && (
                <Badge className="bg-red-600 text-white px-1 py-0 text-xs">
                  <AlertCircle className="w-3 h-3" />
                </Badge>
              )}
            </div>

          </div>

          {/* Image Info */}
          <div className="space-y-2">
            <div className="text-sm text-white font-medium truncate" title={image.product_title}>
              {image.product_title}
            </div>
            
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Pos. {image.position}</span>
              <span>{image.dimensions.width}×{image.dimensions.height}</span>
            </div>

            {/* Issues & Status */}
            <div className="flex flex-wrap gap-1">
              {!image.has_alt_text && (
                <Badge className="bg-red-900 text-red-300 text-xs">Sem Alt-Text</Badge>
              )}
              {image.variant_associations.length === 0 && (
                <Badge className="bg-yellow-900 text-yellow-300 text-xs">Órfã</Badge>
              )}
              {image.variant_associations.length > 0 && (
                <Badge className="bg-blue-900 text-blue-300 text-xs flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  {image.variant_associations.length}
                </Badge>
              )}
            </div>

          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <>
      <Card className="bg-gray-900 border-gray-800">
        <CardContent className="p-6">
          
          {/* Header Actions */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <Checkbox
                checked={paginatedImages.length > 0 && paginatedImages.every(img => selectedImages.includes(img.id))}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-gray-400">
                Selecionar todos ({paginatedImages.length} desta página)
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={selectedImages.length > 0 ? "default" : "ghost"}
                disabled={selectedImages.length === 0}
                className={selectedImages.length > 0 ? "bg-orange-600 hover:bg-orange-700" : ""}
              >
                {selectedImages.length > 0 ? `${selectedImages.length} selecionadas` : "Nenhuma selecionada"}
              </Button>
            </div>
          </div>

          {/* Images Grid */}
          {paginatedImages.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
              {paginatedImages.map(image => (
                <ImageCard key={image.id} image={image} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <ImageIcon className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-400 text-lg">Nenhuma imagem encontrada</p>
              <p className="text-gray-500 text-sm">Tente ajustar os filtros</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center">
              <p className="text-sm text-gray-400">
                Página {currentPage} de {totalPages} • {images.length} imagens no total
              </p>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="border-gray-600"
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="border-gray-600"
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}

          {paginatedImages.length < images.length && (
            <div className="text-center mt-4">
              <Button
                variant="ghost"
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="text-orange-400 hover:text-orange-300"
              >
                <ChevronDown className="w-4 h-4 mr-2" />
                Carregar mais ({images.length - paginatedImages.length} restantes)
              </Button>
            </div>
          )}

        </CardContent>
      </Card>

      {/* Image Preview Dialog */}
      {previewImage && (
        <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
          <DialogContent className="max-w-4xl bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                {previewImage.product_title}
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="flex justify-center">
                <img
                  src={previewImage.url}
                  alt={previewImage.alt || previewImage.product_title}
                  className="max-w-full max-h-[60vh] object-contain rounded-lg"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Dimensões:</p>
                  <p className="text-white">{previewImage.dimensions.width} × {previewImage.dimensions.height} px</p>
                </div>
                <div>
                  <p className="text-gray-400">Posição:</p>
                  <p className="text-white">{previewImage.position}</p>
                </div>
                <div>
                  <p className="text-gray-400">Alt-text:</p>
                  <p className="text-white">{previewImage.alt || "Não definido"}</p>
                </div>
                <div>
                  <p className="text-gray-400">Variantes associadas:</p>
                  <p className="text-white">{previewImage.variant_associations.length}</p>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}