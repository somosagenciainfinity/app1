
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Save, Loader2, Plus, Minus } from "lucide-react";

export default function VariantValuesForm({ analysis, onSubmit, isLoading }) {
  const [priceSettings, setPriceSettings] = useState({});
  const [enabledPrices, setEnabledPrices] = useState({});

  useEffect(() => {
    if (analysis?.optionsUsed) {
      // Inicializar configurações de preços
      const initialSettings = {};
      Object.entries(analysis.optionsUsed).forEach(([optionName, optionData]) => {
        initialSettings[optionName] = {};
        optionData.values.forEach(value => {
          initialSettings[optionName][value] = {
            extraPrice: 0,
            enabled: false
          };
        });
      });
      setPriceSettings(initialSettings);
    }
  }, [analysis]);

  const handlePriceChange = (optionName, value, extraPrice) => {
    setPriceSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        [value]: {
          ...prev[optionName][value],
          extraPrice: parseFloat(extraPrice) || 0
        }
      }
    }));
  };

  const handleEnablePrice = (optionName, value, enabled) => {
    setPriceSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        [value]: {
          ...prev[optionName][value],
          enabled: enabled
        }
      }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const enabledPricesData = {};
    Object.entries(priceSettings).forEach(([optionName, optionValues]) => {
      Object.entries(optionValues).forEach(([value, settings]) => {
        if (settings.enabled && settings.extraPrice !== 0) {
          if (!enabledPricesData[optionName]) {
            enabledPricesData[optionName] = {};
          }
          enabledPricesData[optionName][value] = settings.extraPrice;
        }
      });
    });

    if (Object.keys(enabledPricesData).length === 0) {
      alert("Configure pelo menos um preço extra para uma variante");
      return;
    }

    onSubmit(enabledPricesData);
  };

  const getTotalEnabledPrices = () => {
    let total = 0;
    Object.values(priceSettings).forEach(optionValues => {
      Object.values(optionValues).forEach(settings => {
        if (settings.enabled) total++;
      });
    });
    return total;
  };

  if (!analysis) {
    return (
      <div className="text-center py-12 text-gray-400">
        <DollarSign className="w-16 h-16 mx-auto mb-4 opacity-50" />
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
            Sistema de Preços Extras para Variantes
          </h3>
          <p className="text-gray-400">
            Configure preços adicionais para valores específicos de variantes
          </p>
        </div>

        {/* Example Card */}
        <Card className="bg-gradient-to-r from-orange-900/20 to-orange-800/20 border-orange-600">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-orange-600 rounded-lg">
                <DollarSign className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold">Como Funciona</h4>
                <p className="text-orange-200 text-sm mt-1">
                  <strong>Exemplo:</strong> Produto base R$ 100,00 + TAMANHO "GG" (+R$ 20,00) = R$ 120,00 final
                </p>
                <p className="text-orange-200 text-sm">
                  Os preços extras são somados automaticamente ao preço base do produto.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price Settings */}
        <div className="space-y-6">
          {Object.entries(priceSettings).map(([optionName, optionValues]) => (
            <Card key={optionName} className="bg-gray-800 border-gray-700">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-orange-400" />
                  {optionName}
                  <Badge className="bg-gray-700 text-gray-300">
                    {analysis.optionsUsed[optionName].count} produtos
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(optionValues).map(([value, settings]) => (
                  <div key={value} className="flex items-center gap-4 p-4 bg-gray-700 rounded-lg">
                    <Checkbox
                      checked={settings.enabled}
                      onCheckedChange={(checked) => handleEnablePrice(optionName, value, checked)}
                      className="border-gray-600"
                    />
                    
                    <div className="flex-1">
                      <Badge variant="outline" className="border-gray-600 text-gray-300">
                        {value}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">+R$</span>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={settings.extraPrice}
                        onChange={(e) => handlePriceChange(optionName, value, e.target.value)}
                        disabled={!settings.enabled}
                        className="w-24 bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500"
                        placeholder="0.00"
                      />
                    </div>

                    {settings.enabled && settings.extraPrice > 0 && (
                      <div className="text-sm text-green-400 font-medium">
                        = +{settings.extraPrice.toFixed(2)}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Use Cases Examples */}
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Casos de Uso Populares</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-white font-semibold">Personalização</h4>
                <p className="text-sm text-gray-400">PERSONALIZAR = "SIM" (+R$ 50,00)</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-white font-semibold">Tamanhos Premium</h4>
                <p className="text-sm text-gray-400">TAMANHO = "GG" (+R$ 20,00)</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-white font-semibold">Materiais Especiais</h4>
                <p className="text-sm text-gray-400">MATERIAL = "Premium" (+R$ 100,00)</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-white font-semibold">Opções Extras</h4>
                <p className="text-sm text-gray-400">BORDADO = "Sim" (+R$ 30,00)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submit button */}
      <Card className="bg-gray-900 border-gray-800">
        <CardContent className="p-6">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white font-semibold">Aplicar Preços Extras</p>
              <p className="text-sm text-gray-400">
                {getTotalEnabledPrices()} valores selecionados para preços extras
              </p>
            </div>
            <Button
              type="submit"
              disabled={isLoading || getTotalEnabledPrices() === 0}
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
