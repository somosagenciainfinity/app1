import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { 
  Scissors, 
  FileEdit, 
  Zap, 
  Stamp,
  AlertTriangle,
  Upload,
  Download,
  Settings,
  Image as ImageIcon
} from "lucide-react";

export default function ProcessingActions({ selectedImages, onOperationStart, connection }) {
  const [settings, setSettings] = useState({
    optimizeHeight: 800,
    watermarkOpacity: 50,
    watermarkPosition: "bottom-right"
  });
  const [watermarkFile, setWatermarkFile] = useState(null);

  const processingOptions = [
    {
      id: "optimize",
      title: "Otimizar Tamanho",
      description: "Redimensiona para altura específica mantendo proporção",
      icon: Zap,
      color: "text-green-400",
      destructive: true,
      settings: (
        <div className="space-y-3">
          <Label>Altura alvo (pixels)</Label>
          <div className="flex items-center gap-4">
            <Slider
              value={[settings.optimizeHeight]}
              onValueChange={([value]) => setSettings(prev => ({ ...prev, optimizeHeight: value }))}
              min={400}
              max={2000}
              step={50}
              className="flex-1"
            />
            <span className="text-white w-16">{settings.optimizeHeight}px</span>
          </div>
        </div>
      )
    },
    {
      id: "rename",
      title: "Renomear Arquivos",
      description: "Renomeia com a handle do produto",
      icon: FileEdit,
      color: "text-blue-400",
      destructive: true,
      settings: (
        <div className="p-3 bg-gray-800 rounded text-sm text-gray-300">
          Padrão: <code>[product-handle]-[position].jpg</code>
          <br />
          Exemplo: <code>camiseta-basica-1.jpg</code>
        </div>
      )
    },
    {
      id: "removeBackground",
      title: "Remover Fundo",
      description: "Usa a tecnologia nativa da Shopify",
      icon: Scissors,
      color: "text-purple-400",
      destructive: true,
      settings: (
        <div className="p-3 bg-purple-900/20 border border-purple-500/30 rounded">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-purple-400" />
            <span className="text-purple-300 font-medium">Tecnologia Nativa Shopify</span>
          </div>
          <p className="text-sm text-gray-300">
            Utiliza a mesma API de remoção de fundo do app mobile oficial da Shopify.
            Processamento gratuito e com a melhor qualidade disponível.
          </p>
        </div>
      )
    },
    {
      id: "watermark",
      title: "Adicionar Marca d'Água",
      description: "Aplica logo em todas as imagens",
      icon: Stamp,
      color: "text-orange-400",
      destructive: true,
      settings: (
        <div className="space-y-4">
          <div>
            <Label>Upload da Marca d'Água</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setWatermarkFile(e.target.files[0])}
              className="bg-gray-800 border-gray-700"
            />
          </div>
          <div>
            <Label>Opacidade</Label>
            <div className="flex items-center gap-4">
              <Slider
                value={[settings.watermarkOpacity]}
                onValueChange={([value]) => setSettings(prev => ({ ...prev, watermarkOpacity: value }))}
                min={10}
                max={100}
                step={10}
                className="flex-1"
              />
              <span className="text-white w-12">{settings.watermarkOpacity}%</span>
            </div>
          </div>
        </div>
      )
    }
  ];

  const nonDestructiveOptions = [
    {
      id: "addImage",
      title: "Adicionar Nova Imagem",
      description: "Upload com posição específica",
      icon: Upload,
      action: () => console.log("Add image functionality")
    },
    {
      id: "exportBackup",
      title: "Backup/Exportação",
      description: "Gera ZIP organizado por produtos",
      icon: Download,
      action: () => console.log("Export functionality")
    }
  ];

  const handleProcessingAction = async (actionId) => {
    if (selectedImages.length === 0) return;
    
    const operation = {
      id: `${actionId}-${Date.now()}`,
      type: actionId,
      images: selectedImages,
      settings: settings,
      status: "starting"
    };
    
    onOperationStart(operation);
  };

  if (selectedImages.length === 0) {
    return (
      <Card className="bg-gray-900 border-gray-800 text-center py-12">
        <CardContent>
          <Settings className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-400 text-lg mb-2">Nenhuma imagem selecionada</p>
          <p className="text-gray-500 text-sm">
            Selecione imagens na aba "Navegar & Filtrar" para processá-las
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Destructive Operations Warning */}
      <Card className="bg-red-900/20 border-red-600/50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
            <div>
              <h4 className="text-red-300 font-medium text-sm mb-1">Atenção: Operações Destrutivas</h4>
              <p className="text-red-200 text-sm">
                As operações abaixo irão <strong>substituir as imagens originais</strong>. 
                Certifique-se de ter backup antes de prosseguir.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Processing Operations */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-400" />
            Processamento de Imagens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {processingOptions.map(option => (
            <div key={option.id} className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <option.icon className={`w-5 h-5 ${option.color} mt-0.5`} />
                  <div>
                    <h4 className="text-white font-medium">{option.title}</h4>
                    <p className="text-gray-400 text-sm">{option.description}</p>
                  </div>
                </div>
                
                <Button
                  onClick={() => handleProcessingAction(option.id)}
                  className="bg-orange-600 hover:bg-orange-700"
                  disabled={!connection || (option.id === 'watermark' && !watermarkFile)}
                >
                  Aplicar ({selectedImages.length})
                </Button>
              </div>
              
              {option.settings && (
                <div className="ml-8 p-4 bg-gray-800 rounded border border-gray-700">
                  {option.settings}
                </div>
              )}
            </div>
          ))}
          
        </CardContent>
      </Card>

      {/* Non-Destructive Operations */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-400" />
            Operações Seguras
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nonDestructiveOptions.map(option => (
              <button
                key={option.id}
                onClick={option.action}
                className="p-4 text-left bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-700 hover:border-blue-500/50 transition-all"
              >
                <div className="flex items-center gap-3">
                  <option.icon className="w-5 h-5 text-blue-400" />
                  <div>
                    <h4 className="text-white font-medium">{option.title}</h4>
                    <p className="text-gray-400 text-sm">{option.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}