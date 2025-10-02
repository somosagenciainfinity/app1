import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Type, 
  Wand2, 
  Save, 
  Eye, 
  Grid3X3,
  AlertCircle,
  CheckCircle,
  Layers
} from "lucide-react";

export default function MetadataEditor({ selectedImages, allProducts, onUpdate }) {
  const [altTextTemplate, setAltTextTemplate] = useState("{{ product.title }}");
  const [previewMode, setPreviewMode] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showVariantMatrix, setShowVariantMatrix] = useState(false);

  const availableVariables = [
    { key: "{{ product.title }}", description: "Título do produto" },
    { key: "{{ product.handle }}", description: "Handle do produto" },
    { key: "{{ product.vendor }}", description: "Marca/Fornecedor" },
    { key: "{{ product.type }}", description: "Tipo do produto" },
    { key: "{{ variant.option1 }}", description: "1ª opção da variante (ex: Cor)" },
    { key: "{{ variant.option2 }}", description: "2ª opção da variante (ex: Tamanho)" },
    { key: "{{ variant.option3 }}", description: "3ª opção da variante (ex: Material)" },
    { key: "{{ image.position }}", description: "Posição da imagem" }
  ];

  const generatePreview = (image) => {
    const product = allProducts.find(p => p.id === image.product_id);
    if (!product) return altTextTemplate;

    let preview = altTextTemplate;
    
    // Replace product variables
    preview = preview.replace(/\{\{\s*product\.title\s*\}\}/g, product.title || "");
    preview = preview.replace(/\{\{\s*product\.handle\s*\}\}/g, product.handle || "");
    preview = preview.replace(/\{\{\s*product\.vendor\s*\}\}/g, product.vendor || "");
    preview = preview.replace(/\{\{\s*product\.type\s*\}\}/g, product.product_type || "");
    
    // Replace image variables
    preview = preview.replace(/\{\{\s*image\.position\s*\}\}/g, image.position || "1");
    
    // For variant variables, use the first associated variant or leave empty
    const variant = image.variant_associations[0];
    if (variant) {
      preview = preview.replace(/\{\{\s*variant\.option1\s*\}\}/g, variant.option1 || "");
      preview = preview.replace(/\{\{\s*variant\.option2\s*\}\}/g, variant.option2 || "");
      preview = preview.replace(/\{\{\s*variant\.option3\s*\}\}/g, variant.option3 || "");
    } else {
      preview = preview.replace(/\{\{\s*variant\.[^}]*\}\}/g, "");
    }
    
    return preview.trim();
  };

  const handleBulkAltTextUpdate = async () => {
    if (selectedImages.length === 0) return;
    
    setIsProcessing(true);
    try {
      // This would integrate with your Shopify API update logic
      console.log("Updating alt-text for", selectedImages.length, "images");
      
      const updates = selectedImages.map(image => ({
        id: image.id,
        alt: generatePreview(image)
      }));
      
      // TODO: Implement actual Shopify API calls
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulated delay
      
      onUpdate();
    } catch (error) {
      console.error("Error updating alt-text:", error);
    }
    setIsProcessing(false);
  };

  if (selectedImages.length === 0) {
    return (
      <Card className="bg-gray-900 border-gray-800 text-center py-12">
        <CardContent>
          <Grid3X3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-400 text-lg mb-2">Nenhuma imagem selecionada</p>
          <p className="text-gray-500 text-sm">
            Selecione imagens na aba "Navegar & Filtrar" para editar metadados
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Alt-Text Editor */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Type className="w-5 h-5 text-blue-400" />
            Editor de Texto Alternativo (SEO)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Template Input */}
          <div className="space-y-3">
            <label className="text-sm text-gray-300">Template de Alt-Text</label>
            <Textarea
              value={altTextTemplate}
              onChange={(e) => setAltTextTemplate(e.target.value)}
              placeholder="{{ product.title }} - {{ variant.option1 }}"
              className="bg-gray-800 border-gray-700 text-white"
              rows={3}
            />
            <p className="text-xs text-gray-400">
              Use variáveis para criar textos dinâmicos. O template será aplicado a todas as imagens selecionadas.
            </p>
          </div>

          {/* Available Variables */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">Variáveis Disponíveis</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewMode(!previewMode)}
                className="text-orange-400 hover:text-orange-300"
              >
                <Eye className="w-4 h-4 mr-2" />
                {previewMode ? "Ocultar" : "Visualizar"} Preview
              </Button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {availableVariables.map(variable => (
                <button
                  key={variable.key}
                  onClick={() => setAltTextTemplate(prev => prev + " " + variable.key)}
                  className="text-left p-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 hover:border-orange-500/50 transition-colors"
                  title={variable.description}
                >
                  <code className="text-orange-400 text-xs">{variable.key}</code>
                  <p className="text-gray-400 text-xs mt-1">{variable.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Preview Section */}
          {previewMode && (
            <div className="space-y-3">
              <span className="text-sm text-gray-300">Preview (primeiras 3 imagens)</span>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {selectedImages.slice(0, 3).map(image => {
                  const preview = generatePreview(image);
                  return (
                    <div key={image.id} className="p-3 bg-gray-800 rounded border border-gray-700">
                      <div className="flex items-start gap-3">
                        <img 
                          src={image.url} 
                          alt="" 
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">{image.product_title}</p>
                          <p className="text-orange-400 text-xs mt-1">
                            Alt-text: "{preview}"
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-900 text-blue-300">
                {selectedImages.length} imagens selecionadas
              </Badge>
              <Badge className="bg-red-900 text-red-300">
                {selectedImages.filter(img => !img.has_alt_text).length} sem alt-text
              </Badge>
            </div>
            
            <Button
              onClick={handleBulkAltTextUpdate}
              disabled={isProcessing || !altTextTemplate.trim()}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {isProcessing ? (
                <div className="animate-spin w-4 h-4 border-2 border-white/20 border-t-white rounded-full mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isProcessing ? "Atualizando..." : "Aplicar Alt-Text"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Variant Association Matrix */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-400" />
            Associação de Imagens a Variantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-gray-400">
                Configure quais imagens estão associadas a cada variante dos produtos.
              </p>
              <Button
                onClick={() => setShowVariantMatrix(!showVariantMatrix)}
                variant="outline"
                className="border-gray-600"
              >
                {showVariantMatrix ? "Ocultar" : "Mostrar"} Matriz
              </Button>
            </div>

            {showVariantMatrix && (
              <div className="p-4 bg-gray-800 rounded-lg">
                <p className="text-center text-gray-400">
                  Matriz de associação será implementada aqui
                  <br />
                  <small>Interface para associar imagens específicas a variantes específicas</small>
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}