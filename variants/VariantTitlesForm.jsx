
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tag, Save, Loader2, ArrowRight } from "lucide-react";

export default function VariantTitlesForm({ analysis, onSubmit, isLoading }) {
  const [renameSettings, setRenameSettings] = useState({});
  const [enabledRenames, setEnabledRenames] = useState({});

  useEffect(() => {
    if (analysis?.optionsUsed) {
      // Inicializar configurações de renomeação
      const initialSettings = {};
      Object.keys(analysis.optionsUsed).forEach(optionName => {
        initialSettings[optionName] = {
          currentName: optionName,
          newName: optionName,
          productCount: analysis.optionsUsed[optionName].count
        };
      });
      setRenameSettings(initialSettings);
    }
  }, [analysis]);

  const handleRenameChange = (optionName, newName) => {
    setRenameSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        newName: newName
      }
    }));
  };

  const handleEnableRename = (optionName, enabled) => {
    setEnabledRenames(prev => ({
      ...prev,
      [optionName]: enabled
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const enabledRenamesData = {};
    Object.keys(enabledRenames).forEach(optionName => {
      if (enabledRenames[optionName]) {
        enabledRenamesData[optionName] = renameSettings[optionName];
      }
    });

    if (Object.keys(enabledRenamesData).length === 0) {
      alert("Selecione pelo menos uma opção para renomear");
      return;
    }

    onSubmit(enabledRenamesData);
  };

  if (!analysis) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Tag className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg mb-2">Análise não carregada</p>
        <p className="text-sm">Clique em "Carregar Variantes Existentes" para começar</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="text-center">
          <h3 className="text-xl font-semibold text-white mb-2">
            Renomear Títulos de Opções de Variante
          </h3>
          <p className="text-gray-400">
            Padronize os nomes das opções em todos os produtos da loja
          </p>
        </div>

        <div className="space-y-4">
          {Object.entries(renameSettings).map(([optionName, settings]) => (
            <Card key={optionName} className="bg-gray-800 border-gray-700">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Header with checkbox */}
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id={`enable_${optionName}`}
                      checked={enabledRenames[optionName] || false}
                      onCheckedChange={(checked) => handleEnableRename(optionName, checked)}
                      className="border-gray-600"
                    />
                    <Label 
                      htmlFor={`enable_${optionName}`} 
                      className={`text-lg font-semibold cursor-pointer ${
                        enabledRenames[optionName] ? 'text-white' : 'text-gray-400'
                      }`}
                    >
                      Renomear "{optionName}"
                    </Label>
                    <Badge className="bg-orange-900 text-orange-300">
                      {settings.productCount} produtos
                    </Badge>
                  </div>

                  {enabledRenames[optionName] && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <Label className="text-sm text-gray-400">Nome Atual</Label>
                          <div className="mt-1 p-3 bg-gray-700 rounded-lg border border-gray-600">
                            <span className="text-white font-medium">{settings.currentName}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-center mt-6">
                          <ArrowRight className="w-5 h-5 text-orange-400" />
                        </div>

                        <div className="flex-1">
                          <Label className="text-sm text-gray-400">Novo Nome</Label>
                          <Input
                            value={settings.newName}
                            onChange={(e) => handleRenameChange(optionName, e.target.value)}
                            placeholder="Digite o novo nome"
                            className="mt-1 bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500"
                          />
                        </div>
                      </div>

                      {/* Values preview */}
                      <div>
                        <Label className="text-sm text-gray-400 mb-2 block">
                          Valores encontrados nesta opção:
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          {analysis.optionsUsed[optionName].values.map((value, index) => (
                            <Badge key={index} variant="outline" className="border-gray-600 text-gray-300">
                              {value}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {/* Impact info */}
                      <div className="p-3 bg-gray-700 rounded-lg border-l-4 border-orange-500">
                        <p className="text-sm text-gray-300">
                          <strong>Impacto:</strong> Esta alteração afetará {settings.productCount} produtos que usam a opção "{optionName}". 
                          O título será alterado para "{settings.newName}" mantendo todos os valores existentes.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Submit button */}
      <Card className="bg-gray-900 border-gray-800">
        <CardContent className="p-6">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white font-semibold">Aplicar Renomeações</p>
              <p className="text-sm text-gray-400">
                {Object.keys(enabledRenames).filter(key => enabledRenames[key]).length} opções selecionadas
              </p>
            </div>
            <Button
              type="submit"
              disabled={isLoading || Object.keys(enabledRenames).filter(key => enabledRenames[key]).length === 0}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 h-auto text-lg font-semibold"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Aplicar Alterações
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
