import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tag, Save, Loader2, DollarSign, Plus, GripVertical, Trash2, Edit3, ChevronDown, ChevronUp, Baby, Users, Palette, Package, CheckCircle, Calendar as CalendarIcon, AlertTriangle, Layers } from "lucide-react";
import ScheduleModal from "../common/ScheduleModal";

export default function VariantManagementForm({ analysis, onSubmit, onScheduleTask, isLoading, connection }) {
  const [variantSettings, setVariantSettings] = useState({});
  const [expandedOptions, setExpandedOptions] = useState({});
  const [pendingChangesCount, setPendingChangesCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editMode, setEditMode] = useState('unified');
  const [priceGroupSettings, setPriceGroupSettings] = useState({});

  const categorizeVariantValues = useCallback((values, originalOrder) => {
    const categories = {
      sizes_kids: { values: [], icon: Baby, title: "Tamanhos Infantis", color: "bg-pink-900/50 border-pink-700" },
      sizes_adult: { values: [], icon: Users, title: "Tamanhos Adultos", color: "bg-blue-900/50 border-blue-700" },
      colors: { values: [], icon: Palette, title: "Cores", color: "bg-purple-900/50 border-purple-700" }
    };

    // ✅ CORREÇÃO: Usar SEMPRE a ordem original se disponível
    const orderedValues = originalOrder && originalOrder.length > 0 ? originalOrder : values;
    
    // Arrays temporários para manter índices
    const kidsIndices = [];
    const adultIndices = [];
    const colorIndices = [];
    const uncategorizedIndices = [];

    // Primeiro passo: categorizar e guardar índices originais
    orderedValues.forEach((value, shopifyIndex) => {
      const lowerValue = value.toLowerCase().trim();

      if (lowerValue.includes('year') || lowerValue.includes('anos') || lowerValue.includes('años') || 
          lowerValue.match(/^\d+-\d+\s*(years?|anos?|años?)/i) || 
          lowerValue.match(/^(2-3|3-4|4-5|5-6|6-7|7-8|8-9|9-10|10-11|11-12|12-13|13-14|14-15|15-16)\s*(years?|anos?|años?|y)/i)) {
        kidsIndices.push(shopifyIndex);
      } else if (
        ['xs', 'xp', 'pp', 's', 'p', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl',
         'rn', 'recém-nascido', 'recém nascido', 'recem-nascido', 'recem nascido', 'rn/pp', 'pp', 'pequeno', 
         'extra pequeno', 'extra-pequeno', 'p', 'pequeno', 'm', 'médio', 'medio', 'medium', 'g', 'grande', 'large',
         'gg', 'extra grande', 'extra-grande', 'extra large', 'extra-large', 'xgg', 'extra extra grande', 
         'extra-extra-grande', '3gg', 'triplo g', 'triplo-g', 'triple g', 'triple-g', '4gg', 'quadruplo g', 
         'quadruplo-g', 'quadruple g', 'quadruple-g', '5gg', 'quintuplo g', 'quintuplo-g', 'quintuple g', 
         'quintuple-g', '6gg', 'sextuplo g', 'sextuplo-g', 'sextuple g', 'sextuple-g', '7gg', 'septuplo g', 
         'septuplo-g', 'septuple g', 'septuple-g', '8gg', 'octuplo g', 'octuplo-g', 'octuple g', 'octuple-g',
         'eg', 'especial grande', 'especial-grande', 'xeg', 'extra especial grande', 'extra-especial-grande',
         'egg', 'especial extra grande', 'especial-extra-grande', 'xegg', 'extra especial extra grande', 
         'extra-especial-extra-grande', '3egg', 'triplo especial extra grande', 'triplo-especial-extra-grande',
         '4egg', 'quadruplo especial extra grande', 'quadruplo-especial-extra-grande', '5egg', 
         'quintuplo especial extra grande', 'quintuplo-especial-extra-grande', '2gg', 'duplo g', 'duplo-g', 
         'double g', 'double-g', 'xxgg', 'extra extra gg', 'extra-extra-gg', 'xxxgg', 'triplo extra gg', 
         'triplo-extra-gg', '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', '58', '60', 
         '62', '64', '66', '68', '70', '72', '74', '76', '78', '80', '33', '34', '35', '36', '37', '38', 
         '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', 'xs/pp', 's/p', 'm/m', 
         'l/g', 'xl/gg', 'xxl/xgg', 'xxxl/3gg', 'extra small', 'extra-small', 'extrasmall', 'small', 'medium', 
         'large', 'extra large', 'extra-large', 'extralarge', 'double xl', 'double-xl', 'doublexl', 'triple xl', 
         'triple-xl', 'triplexl', 'quadruple xl', 'quadruple-xl', 'quadruplexl', 'quintuple xl', 'quintuple-xl', 
         'quintuplexl', 'plus size', 'plus-size', 'plussize', 'tamanho grande', 'tam grande', 'super size', 
         'super-size', 'supersize', 'mega size', 'mega-size', 'megasize', 'pp/xs', 'p/s', 'm/m', 'g/l', 
         'gg/xl', 'xgg/xxl', '3gg/xxxl', '1g', '2g', '3g', '4g', '5g', '6g', '7g', '8g', '9g', '10g',
         'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'mega', 'super', 'ultra', 'hiper', 
         'maxi', 'max', 'mega g', 'mega-g', 'super g', 'super-g', 'ultra g', 'ultra-g', 'hiper g', 'hiper-g', 
         'maxi g', 'maxi-g', 'max g', 'max-g', 'ssss', 'sss', 'ss' // ✅ ADICIONADO SSSS, SSS, SS
        ].includes(lowerValue) || 
        lowerValue.match(/^(extra\s*)?(small|medium|large|pequeno|médio|medio|grande)/i) ||
        lowerValue.match(/^\d+(cm|mm|pol|inch|polegada|polegadas)$/i) ||
        lowerValue.match(/^tam\s*(pp|p|m|g|gg|xgg|3gg|4gg|5gg|6gg|7gg|8gg|eg|egg|xs|s|l|xl|xxl|xxxl)/i) ||
        lowerValue.match(/^tamanho\s*(pp|p|m|g|gg|xgg|3gg|4gg|5gg|6gg|7gg|8gg|eg|egg|xs|s|l|xl|xxl|xxxl|pequeno|médio|medio|grande)/i) ||
        lowerValue.match(/^(\d+)?g{2,}$/i) ||
        lowerValue.match(/^(\d+)?egg$/i) ||
        lowerValue.match(/^x{1,}egg$/i) ||
        lowerValue.match(/^s{2,}$/i) || // ✅ ADICIONADO: detecta SS, SSS, SSSS, etc
        lowerValue.match(/^(triplo|quadruplo|quintuplo|sextuplo|septuplo|octuplo)\s*(g|gg|egg)/i) ||
        lowerValue.match(/^(triple|quadruple|quintuple|sextuple|septuple|octuple)\s*(g|gg|xl)/i)
      ) {
        adultIndices.push(shopifyIndex);
      } else if (
        // ... código de cores mantém igual ...
        ['vermelho', 'azul', 'verde', 'preto', 'branco', 'amarelo', 'rosa', 'roxo', 'laranja', 'marrom', 'cinza',
         // ... resto das cores ...
        ].includes(lowerValue) || 
        lowerValue.includes('color') || lowerValue.includes('cor') || lowerValue.includes('colour') ||
        lowerValue.match(/^(cor|color|colour)\s/i) ||
        lowerValue.match(/\s(cor|color|colour)$/i) ||
        lowerValue.match(/(claro|clara|escuro|escura|light|dark|bright|pale|deep|vivid|intenso|intensa)/i)
      ) {
        colorIndices.push(shopifyIndex);
      } else {
        uncategorizedIndices.push(shopifyIndex);
      }
    });

    // Determinar categoria predominante para valores não categorizados
    if (uncategorizedIndices.length > 0) {
      if (adultIndices.length >= kidsIndices.length) {
        adultIndices.push(...uncategorizedIndices);
      } else {
        kidsIndices.push(...uncategorizedIndices);
      }
    }

    // ✅ CORREÇÃO PRINCIPAL: Manter a ordem original do Shopify
    // Ordenar os índices mantendo a ordem original
    kidsIndices.sort((a, b) => a - b);
    adultIndices.sort((a, b) => a - b);
    colorIndices.sort((a, b) => a - b);

    // Construir os valores finais NA ORDEM ORIGINAL
    if (kidsIndices.length > 0) {
      categories.sizes_kids.values = kidsIndices.map((index, categoryIndex) => ({
        value: orderedValues[index],
        shopifyIndex: index,
        order: categoryIndex
      }));
    }

    if (adultIndices.length > 0) {
      categories.sizes_adult.values = adultIndices.map((index, categoryIndex) => ({
        value: orderedValues[index],
        shopifyIndex: index,
        order: categoryIndex
      }));
    }

    if (colorIndices.length > 0) {
      categories.colors.values = colorIndices.map((index, categoryIndex) => ({
        value: orderedValues[index],
        shopifyIndex: index,
        order: categoryIndex
      }));
    }

    // Remover categorias vazias
    const finalCategories = {};
    Object.entries(categories).forEach(([key, category]) => {
      if (category.values.length > 0) {
        finalCategories[key] = category;
      }
    });

    return finalCategories;
  }, []);

  const hasMultiplePriceGroups = useCallback((analysis) => {
    if (!analysis?.optionsUsed) return false;
    
    for (const [optionName, optionData] of Object.entries(analysis.optionsUsed)) {
      if (optionData.priceAnalysis) {
        for (const [valueName, valueData] of Object.entries(optionData.priceAnalysis)) {
          if (valueData.hasMultiplePriceGroups && valueData.priceGroups?.length > 1) {
            return true;
          }
        }
      }
    }
    return false;
  }, []);

  useEffect(() => {
    if (analysis?.optionsUsed) {
      console.log('🔄 VariantManagementForm: Inicializando com análise...');
      console.log('📊 Dados da análise:', {
        optionsCount: Object.keys(analysis.optionsUsed).length,
        totalVariants: analysis.totalVariants,
        productsAnalyzed: analysis.productsAnalyzed,
        debugInfo: analysis.debugInfo
      });

      const hasMultipleGroups = hasMultiplePriceGroups(analysis);
      if (hasMultipleGroups) {
        setEditMode('grouped');
      }

      const initialSettings = {};
      const initialExpanded = {};
      const initialPriceGroups = {};

      Object.entries(analysis.optionsUsed).forEach(([optionName, optionData]) => {
        console.log(`\n⚙️ Processando opção: ${optionName}`);
        console.log(`  - Contagem: ${optionData.count}`);
        console.log(`  - Valores únicos: ${optionData.originalOrder?.length || 0}`);
        console.log(`  - Análise de preços: ${Object.keys(optionData.priceAnalysis || {}).length} valores`);

        const originalOrder = optionData.originalOrder || optionData.values || [];
        const categories = categorizeVariantValues(optionData.values || [], originalOrder);

        const organizedValues = {};
        Object.entries(categories).forEach(([categoryKey, categoryData]) => {
          if (categoryData.values.length > 0) {
            console.log(`  📂 Categoria ${categoryKey}: ${categoryData.values.length} valores`);
            organizedValues[categoryKey] = {
              ...categoryData,
              values: categoryData.values.map((item, categoryIndex) => {
                const priceData = optionData.priceAnalysis?.[item.value] || {
                  extraPrice: 0,
                  averagePrice: 0,
                  hasSignificantExtra: false,
                  variantCount: 0,
                  minPrice: 0,
                  maxPrice: 0,
                  analysis: 'Sem dados de análise',
                  priceGroups: []
                };
                
                const realExtraPrice = priceData.extraPrice || 0;
                console.log(`    💰 Valor "${item.value}": preço extra R$ ${realExtraPrice.toFixed(2)} (${priceData.variantCount} variants) - ${priceData.analysis}`);

                if (priceData.hasMultiplePriceGroups && priceData.priceGroups) {
                  priceData.priceGroups.forEach((group, groupIndex) => {
                    const groupKey = `${optionName}_${item.value}_group${groupIndex}`;
                    if (!initialPriceGroups[groupKey]) {
                      initialPriceGroups[groupKey] = {
                        optionName,
                        valueName: item.value,
                        extraPrice: group.extraPrice,
                        originalExtraPrice: group.extraPrice,
                        productCount: group.productCount,
                        products: group.products,
                        enabled: false,
                        newName: item.value
                      };
                    }
                  });
                }

                return {
                  id: `${optionName}_${categoryKey}_${item.value}_${item.shopifyIndex}`,
                  originalName: item.value,
                  newName: item.value,
                  extraPrice: realExtraPrice,
                  originalExtraPrice: realExtraPrice,
                  enabled: false,
                  order: categoryIndex,
                  isNew: false,
                  category: categoryKey,
                  shopifyIndex: item.shopifyIndex,
                  priceData: priceData,
                  hasMultiplePriceGroups: priceData.hasMultiplePriceGroups || false
                };
              })
            };
          }
        });

        initialSettings[optionName] = {
          titleEnabled: false,
          newTitle: optionName,
          originalTitle: optionName,
          productCount: optionData.count || 0,
          originalOrder: originalOrder,
          categorizedValues: organizedValues,
          position: optionData.position || 1,
          totalVariantsAnalyzed: Object.values(optionData.priceAnalysis || {})
            .reduce((sum, data) => sum + (data.variantCount || 0), 0)
        };

        initialExpanded[optionName] = false;
      });

      console.log('✅ Configurações inicializadas para', Object.keys(initialSettings).length, 'opções');
      setVariantSettings(initialSettings);
      setExpandedOptions(initialExpanded);
      setPriceGroupSettings(initialPriceGroups);
    }
  }, [analysis, categorizeVariantValues, hasMultiplePriceGroups]);

  useEffect(() => {
    const handleOperationComplete = () => {
      setShowSummary(false);
    };

    window.addEventListener('variantOperationComplete', handleOperationComplete);
    return () => {
      window.removeEventListener('variantOperationComplete', handleOperationComplete);
    };
  }, []);

  useEffect(() => {
    let count = 0;
    
    if (editMode === 'grouped') {
      Object.values(priceGroupSettings).forEach(group => {
        if (group.enabled) {
          const nameChanged = group.newName !== group.valueName;
          const priceChanged = Math.abs(group.extraPrice - group.originalExtraPrice) > 0.01;
          if (nameChanged || priceChanged) count++;
        }
      });
    } else {
      Object.values(variantSettings).forEach(option => {
        if (option.titleEnabled && option.newTitle !== option.originalTitle) {
          count++;
        }
        if (option.categorizedValues) {
          Object.values(option.categorizedValues).forEach(category => {
            const categoryValues = Array.isArray(category.values) ? category.values : [];
            if (category.orderChanged) {
              count++;
            }
            categoryValues.forEach(value => {
              if (value && value.enabled) {
                if (value.isNew) {
                  if (value.newName && value.newName.trim()) count++;
                } else {
                  const nameChanged = value.newName !== value.originalName;
                  const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
                  if (nameChanged || priceChanged) count++;
                }
              }
            });
          });
        }
      });
    }
    
    setPendingChangesCount(count);
    
    if (count > 0) {
      setShowSummary(true);
    } else {
      setShowSummary(false);
    }
  }, [variantSettings, priceGroupSettings, editMode]);

  const handleTitleChange = useCallback((optionName, field, value) => {
    setVariantSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        [field]: value
      }
    }));
  }, []);

  const handleValueChange = useCallback((optionName, categoryKey, valueId, field, value) => {
    setVariantSettings(prev => {
      const newSettings = { ...prev };
      
      if (!newSettings[optionName]?.categorizedValues?.[categoryKey]) {
        return prev;
      }
      
      newSettings[optionName] = {
        ...newSettings[optionName],
        categorizedValues: {
          ...newSettings[optionName].categorizedValues,
          [categoryKey]: {
            ...newSettings[optionName].categorizedValues[categoryKey],
            values: newSettings[optionName].categorizedValues[categoryKey].values.map(v => {
              if (v.id === valueId) {
                const updatedValue = { ...v };
                
                if (field === 'extraPrice') {
                  const newExtraPrice = parseFloat(value) || 0;
                  
                  if (!updatedValue.hasBeenModified) {
                    updatedValue.originalExtraPriceInitial = updatedValue.originalExtraPrice || 0;
                    updatedValue.hasBeenModified = true;
                  }
                  
                  updatedValue.extraPrice = newExtraPrice;
                  updatedValue.originalExtraPrice = updatedValue.originalExtraPriceInitial || updatedValue.originalExtraPrice || 0;
                  updatedValue.priceChanged = Math.abs(newExtraPrice - (updatedValue.originalExtraPriceInitial || updatedValue.originalExtraPrice || 0)) > 0.01;
                } else {
                  updatedValue[field] = value;
                  
                  if (field === 'newName') {
                    updatedValue.nameChanged = value !== updatedValue.originalName;
                  }
                  
                  if (field === 'enabled') {
                    if (!value) {
                      updatedValue.priceChanged = false;
                      updatedValue.nameChanged = false;
                    }
                  }
                }
                
                return updatedValue;
              }
              return v;
            })
          }
        }
      };
      
      return newSettings;
    });
  }, []);

  const handlePriceGroupChange = useCallback((groupKey, field, value) => {
    setPriceGroupSettings(prev => ({
      ...prev,
      [groupKey]: {
        ...prev[groupKey],
        [field]: value
      }
    }));
  }, []);

  const handleAddValue = useCallback((optionName, categoryKey) => {
    const currentValues = variantSettings[optionName]?.categorizedValues?.[categoryKey]?.values || [];
    const nextOrder = currentValues.length > 0 ? Math.max(...currentValues.map(v => v.order || 0)) + 1 : 0;

    const newValue = {
      id: `${optionName}_${categoryKey}_new_${Date.now()}`,
      originalName: "",
      newName: "",
      extraPrice: 0,
      originalExtraPrice: 0,
      enabled: true,
      order: nextOrder,
      isNew: true,
      category: categoryKey,
      shopifyIndex: -1,
      priceData: {
        averagePrice: 0,
        variantCount: 0,
        hasSignificantExtra: false,
        minPrice: 0,
        maxPrice: 0,
        analysis: 'Novo valor'
      }
    };

    console.log(`🆕 Criando novo valor com ordem: ${nextOrder}`);

    setVariantSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        categorizedValues: {
          ...prev[optionName].categorizedValues,
          [categoryKey]: {
            ...prev[optionName].categorizedValues[categoryKey],
            values: [...prev[optionName].categorizedValues[categoryKey].values, newValue],
            orderChanged: true
          }
        }
      }
    }));
  }, [variantSettings]);

  const handleRemoveValue = useCallback((optionName, categoryKey, valueId) => {
    setVariantSettings(prev => {
      const currentCategory = prev[optionName]?.categorizedValues?.[categoryKey];
      if (!currentCategory) return prev;

      const updatedValues = currentCategory.values.filter(v => v.id !== valueId);

      return {
        ...prev,
        [optionName]: {
          ...prev[optionName],
          categorizedValues: {
            ...prev[optionName].categorizedValues,
            [categoryKey]: {
              ...currentCategory,
              values: updatedValues,
              orderChanged: true
            }
          }
        }
      };
    });
  }, []);

  const moveValue = useCallback((optionName, categoryKey, dragIndex, dropIndex) => {
    setVariantSettings(prev => {
      const category = prev[optionName]?.categorizedValues?.[categoryKey];
      if (!category || !Array.isArray(category.values)) {
        console.error("Tentativa de mover valor em uma categoria inválida ou sem array de valores.", { optionName, categoryKey });
        return prev;
      }

      const values = [...category.values];
      const draggedValue = values[dragIndex];

      if (!draggedValue) {
        console.error("Tentativa de mover um valor indefinido.", { dragIndex });
        return prev;
      }

      values.splice(dragIndex, 1);
      values.splice(dropIndex, 0, draggedValue);

      const updatedValues = values.map((value, index) => ({
        ...value,
        order: index
      }));

      return {
        ...prev,
        [optionName]: {
          ...prev[optionName],
          categorizedValues: {
            ...prev[optionName].categorizedValues,
            [categoryKey]: {
              ...category,
              values: updatedValues,
              orderChanged: true
            }
          }
        }
      };
    });
  }, []);

  const handleDragStart = useCallback((e, optionName, categoryKey, index) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ optionName, categoryKey, index }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback((e, optionName, categoryKey, dropIndex) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    if (data.optionName === optionName && data.categoryKey === categoryKey && data.index !== dropIndex) {
      moveValue(optionName, categoryKey, data.index, dropIndex);
    }
  }, [moveValue]);

  const toggleExpanded = useCallback((optionName) => {
    setExpandedOptions(prev => ({
      ...prev,
      [optionName]: !prev[optionName]
    }));
  }, []);

  const hasEffectiveChange = useCallback((value) => {
    if (value.isNew) return value.newName.trim().length > 0;
    const nameChanged = value.newName !== value.originalName;
    const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
    return nameChanged || priceChanged;
  }, []);

  const buildSubmitData = useCallback(() => {
    const submitData = {
      titleChanges: {},
      valueChanges: {},
      newValues: {},
      removedValues: {},
      orderChanges: {},
      priceUpdates: {},
      priceGroups: {}
    };

    if (editMode === 'grouped') {
      const groupedByOption = {};
      
      Object.entries(priceGroupSettings).forEach(([groupKey, group]) => {
        if (!group.enabled) return;
        
        const { optionName, valueName } = group;
        
        if (!groupedByOption[optionName]) {
          groupedByOption[optionName] = {};
        }
        
        if (!groupedByOption[optionName][valueName]) {
          groupedByOption[optionName][valueName] = [];
        }
        
        groupedByOption[optionName][valueName].push({
          extraPrice: group.extraPrice,
          originalExtraPrice: group.originalExtraPrice,
          newName: group.newName,
          productCount: group.productCount,
          products: group.products
        });
      });
      
      submitData.priceGroups = groupedByOption;
      
      Object.entries(groupedByOption).forEach(([optionName, values]) => {
        if (!submitData.valueChanges[optionName]) {
          submitData.valueChanges[optionName] = {};
        }
        
        Object.entries(values).forEach(([valueName, groups]) => {
          groups.forEach((group, index) => {
            const groupKey = `${valueName}_group${index}`;
            submitData.valueChanges[optionName][groupKey] = {
              originalName: valueName,
              newName: group.newName,
              extraPrice: group.extraPrice,
              originalExtraPrice: group.originalExtraPrice,
              productIds: group.products.map(p => p.productId)
            };
          });
        });
      });
    } else {
      Object.entries(variantSettings).forEach(([optionName, option]) => {
        if (option.titleEnabled && option.newTitle !== option.originalTitle) {
          submitData.titleChanges[optionName] = option.newTitle;
        }

        const optionValueChanges = {};
        const optionNewValues = [];
        const optionPriceUpdates = {};
        const allOrderedValues = [];
        let hasOverallOrderChanged = false;

        if (option.categorizedValues) {
          let allValuesForOption = [];
          Object.entries(option.categorizedValues).forEach(([categoryKey, category]) => {
            const categoryValues = Array.isArray(category.values) ? category.values : [];
            allValuesForOption = allValuesForOption.concat(
              categoryValues.map(v => ({ ...v, categoryKey: categoryKey }))
            );
          });

          allValuesForOption.sort((a, b) => (a.order || 0) - (b.order || 0));

          const originalOrderNames = option.originalOrder || [];
          const currentOrderNames = allValuesForOption
            .filter(v => v && v.enabled)
            .map(v => v.isNew ? v.newName : v.originalName)
            .filter(name => name);

          const originalOrderString = JSON.stringify(originalOrderNames.map(name => name.toLowerCase()));
          const currentOrderString = JSON.stringify(currentOrderNames.map(name => name.toLowerCase()));

          hasOverallOrderChanged = originalOrderString !== currentOrderString ||
            Object.values(option.categorizedValues).some(cat => cat.orderChanged);

          allValuesForOption.forEach((value, finalIndex) => {
            if (!value) return;

            const finalName = value.isNew ? value.newName.trim() : value.originalName;
            allOrderedValues.push({
              name: finalName,
              newOrder: finalIndex,
              isNew: value.isNew,
              category: value.category,
              shopifyIndex: value.shopifyIndex
            });

            if (value.enabled) {
              if (value.isNew) {
                if (value.newName && value.newName.trim()) {
                  optionNewValues.push({
                    name: value.newName.trim(),
                    extraPrice: value.extraPrice,
                    order: finalIndex,
                    category: value.category,
                    shopifyIndex: value.shopifyIndex
                  });
                  console.log(`🆕 Novo valor "${value.newName.trim()}" será criado na posição ${finalIndex}`);
                }
              } else {
                const nameChanged = value.newName !== value.originalName;
                const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;

                if (nameChanged || priceChanged) {
                  optionValueChanges[value.originalName] = {
                    newName: value.newName.trim(),
                    extraPrice: value.extraPrice,
                    originalExtraPrice: value.originalExtraPrice || 0,
                    category: value.category,
                    shopifyIndex: value.shopifyIndex
                  };

                  if (priceChanged) {
                    optionPriceUpdates[value.originalName] = {
                      newExtraPrice: value.extraPrice,
                      originalExtraPrice: value.originalExtraPrice || 0,
                      updateVariantPrice: true,
                      updateCompareAtPrice: true
                    };
                  }
                }
              }
            }
          });
        }

        if (hasOverallOrderChanged) {
          submitData.orderChanges[optionName] = allOrderedValues
            .filter(v => v.name.trim() !== "");
        }

        if (Object.keys(optionValueChanges).length > 0) {
          submitData.valueChanges[optionName] = optionValueChanges;
        }

        if (optionNewValues.length > 0) {
          submitData.newValues[optionName] = optionNewValues;
        }

        if (Object.keys(optionPriceUpdates).length > 0) {
          submitData.priceUpdates[optionName] = optionPriceUpdates;
        }
      });
    }

    console.log('📤 Dados para processamento:', submitData);
    return submitData;
  }, [variantSettings, priceGroupSettings, editMode]);

  const isFormValid = useCallback(() => {
    const errors = [];
    let hasEnabledChanges = false;

    if (editMode === 'grouped') {
      Object.values(priceGroupSettings).forEach(group => {
        if (group.enabled) {
          if (!group.newName.trim()) {
            errors.push(`Nome do valor não pode estar vazio para grupo com ${group.productCount} produtos`);
          }
          if (group.extraPrice < 0) {
            errors.push(`Preço extra deve ser maior ou igual a zero`);
          }
          hasEnabledChanges = true;
        }
      });
    } else {
      Object.entries(variantSettings).forEach(([optionName, option]) => {
        if (option.titleEnabled && !option.newTitle.trim()) {
          errors.push(`Título da opção "${optionName}" não pode estar vazio`);
        }

        if (option.titleEnabled && option.newTitle !== option.originalTitle) {
          hasEnabledChanges = true;
        }

        if (option.categorizedValues) {
          let allOptionValues = [];
          Object.values(option.categorizedValues).forEach(category => {
            allOptionValues = allOptionValues.concat(
              Array.isArray(category.values) ? category.values : []
            );
            if (category.orderChanged) {
              hasEnabledChanges = true;
            }
          });

          const enabledValues = allOptionValues.filter(v => v && v.enabled);

          enabledValues.forEach(value => {
            if (!value.newName.trim()) {
              errors.push(`Nome do valor não pode estar vazio na opção "${optionName}" (Valor: "${value.originalName || value.id}")`);
            }
            if (value.extraPrice < 0) {
              errors.push(`Preço extra deve ser maior ou igual a zero na opção "${optionName}" (Valor: "${value.newName}")`);
            }
            if (hasEffectiveChange(value)) {
              hasEnabledChanges = true;
            }
          });

          const names = enabledValues.map(v => v.newName.trim().toLowerCase());
          if (names.length !== [...new Set(names)].length) {
            errors.push(`Valores duplicados encontrados na opção "${optionName}". Certifique-se de que cada valor tenha um nome único.`);
          }
        }
      });
    }

    if (errors.length > 0) {
      alert("Erros encontrados:\n" + errors.join("\n"));
      return false;
    }

    if (!hasEnabledChanges) {
      alert("Selecione pelo menos uma alteração para aplicar ou agendar");
      return false;
    }

    return true;
  }, [variantSettings, priceGroupSettings, editMode, hasEffectiveChange]);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!isFormValid()) return;

    const productId = analysis?.allVariants?.[0]?.productId;
    const submitData = buildSubmitData();
    onSubmit(submitData, productId);
  }, [isFormValid, buildSubmitData, onSubmit, analysis]);

  const handleScheduleTask = useCallback(() => {
    if (!isFormValid()) return;
    setShowScheduleModal(true);
  }, [isFormValid]);

  const handleScheduleSuccess = useCallback((scheduleInfo) => {
    console.log('📅 Schedule Info recebido:', scheduleInfo);

    if (onScheduleTask) {
        const scheduledDate = scheduleInfo.scheduledDate || scheduleInfo.scheduled_for || 
                           scheduleInfo.dateTime || scheduleInfo.date || 
                           scheduleInfo.scheduledFor || scheduleInfo.scheduledDateTime;

        if (!scheduledDate) {
            console.error('❌ Nenhuma data encontrada no scheduleInfo:', scheduleInfo);
            alert('Erro: Data de agendamento não encontrada');
            return;
        }

        // ✅ CORREÇÃO: Passar TODAS as informações incluindo NOTIFICAÇÕES
        onScheduleTask({
            submitData: buildSubmitData(),
            scheduledDate: scheduledDate,
            taskName: scheduleInfo.name || scheduleInfo.taskName || `Gerenciamento de Variantes`,
            priority: scheduleInfo.priority || 'medium',
            description: scheduleInfo.description || `Gerenciar variantes do produto`,
            
            // ✅ ADICIONAR AS NOTIFICAÇÕES!
            notifications: scheduleInfo.notifications,
            notification_scheduled_for: scheduleInfo.notification_scheduled_for,
            
            // ✅ ADICIONAR TAMBÉM AS INFORMAÇÕES DA TAREFA
            task_info: scheduleInfo.task_info,
            estimated_duration: scheduleInfo.estimated_duration
        });
    }
    setShowScheduleModal(false);
}, [onScheduleTask, buildSubmitData]);

  const getChangeSummary = useMemo(() => {
    let titleChanges = 0;
    let valueChanges = 0;
    let newValues = 0;
    let orderChanges = 0;
    let priceGroupChanges = 0;

    if (editMode === 'grouped') {
      Object.values(priceGroupSettings).forEach(group => {
        if (group.enabled) {
          priceGroupChanges++;
        }
      });
    } else {
      Object.values(variantSettings).forEach(option => {
        if (option.titleEnabled && option.newTitle !== option.originalTitle) {
          titleChanges++;
        }

        if (option.categorizedValues) {
          let hasOptionOrderChanged = false;

          Object.values(option.categorizedValues).forEach(category => {
            if (category.orderChanged) {
              hasOptionOrderChanged = true;
            }

            const categoryValues = Array.isArray(category.values) ? category.values : [];

            categoryValues.forEach(value => {
              if (value && value.enabled) {
                if (value.isNew && value.newName && value.newName.trim()) {
                  newValues++;
                } else {
                  const nameChanged = value.newName !== value.originalName;
                  const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
                  if (nameChanged || priceChanged) valueChanges++;
                }
              }
            });
          });

          if (hasOptionOrderChanged) {
            orderChanges++;
          }
        }
      });
    }

    return { titleChanges, valueChanges, newValues, orderChanges, priceGroupChanges };
  }, [variantSettings, priceGroupSettings, editMode]);

  const getTaskData = useCallback(() => {
    const submitPayload = buildSubmitData();
    const productId = analysis?.allVariants?.[0]?.productId;
    const productTitle = analysis?.allVariants?.[0]?.productTitle || 
                        analysis?.allVariants?.[0]?.productHandle || 
                        `Produto ${productId}`;

    return {
      taskType: "variant_management",
      payload: {
        submitData: submitPayload,
        productId: productId,
        productTitle: productTitle,
      },
      itemCount: pendingChangesCount,
      summary: `Aplicar ${pendingChangesCount} alterações de variantes para o produto "${productTitle}"`,
      metadata: {
        productTitle: productTitle,
        productId: productId,
        changes: { ...getChangeSummary }
      }
    };
  }, [buildSubmitData, pendingChangesCount, analysis, getChangeSummary]);

  const renderValueEditor = useCallback((optionName, categoryKey, value, index) => {
    return (
      <div
        key={value.id}
        className={`bg-black/20 rounded-lg p-3 transition-all`}
        draggable
        onDragStart={(e) => handleDragStart(e, optionName, categoryKey, index)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, optionName, categoryKey, index)}
      >
        <div className="grid grid-cols-12 gap-3 items-center">
          <div className="col-span-1 flex items-center justify-center">
            <GripVertical className="w-4 h-4 text-gray-500 cursor-move hover:text-gray-300" />
          </div>
          <div className="col-span-1 flex items-center justify-center">
            <Checkbox
              checked={value.enabled}
              onCheckedChange={(checked) =>
                handleValueChange(optionName, categoryKey, value.id, 'enabled', checked)
              }
              className="border-gray-600"
            />
          </div>
          <div className="col-span-4">
            <Label className="text-xs text-gray-400 flex items-center gap-1 mb-1">
              Nome do valor
              {value.isNew && (
                <Badge className="bg-green-800 text-green-300 text-xs px-1">
                  NOVO
                </Badge>
              )}
              {value.hasMultiplePriceGroups && (
                <Badge className="bg-yellow-800 text-yellow-300 text-xs px-1">
                  MÚLTIPLOS
                </Badge>
              )}
            </Label>
            <Input
              value={value.newName}
              onChange={(e) =>
                handleValueChange(optionName, categoryKey, value.id, 'newName', e.target.value)
              }
              disabled={!value.enabled || value.hasMultiplePriceGroups}
              placeholder={value.isNew ? "Nome do novo valor" : value.originalName}
              className="bg-white text-black border-gray-600 focus:border-orange-500 text-sm h-10"
            />
          </div>
          <div className="col-span-3">
            <Label className="text-xs text-gray-400 mb-1 block">
              Preço extra (R$)
            </Label>
            <div className="relative">
              <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-500" />
              <Input
                type="number"
                step="0.01"
                min="0"
                value={value.extraPrice}
                onChange={(e) => {
                  const numericValue = parseFloat(e.target.value) || 0;
                  handleValueChange(optionName, categoryKey, value.id, 'extraPrice', numericValue);
                }}
                onFocus={(e) => e.target.select()}
                disabled={!value.enabled || value.hasMultiplePriceGroups}
                placeholder="0.00"
                className={`bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500 text-sm pl-6 h-10 ${
                  value.extraPrice > 0 ? 'ring-1 ring-green-500' : ''
                }`}
              />
            </div>
          </div>
          <div className="col-span-2 flex items-center justify-end">
            <Button
              type="button"
              onClick={() => handleRemoveValue(optionName, categoryKey, value.id)}
              className="bg-red-600 hover:bg-red-700 text-xs px-2 py-1 h-8"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {value.enabled && (
          <div className="mt-2 p-2 bg-black/30 rounded text-xs space-y-1">
            {value.hasMultiplePriceGroups && (
              <span className="text-yellow-300 block">
                ⚠️ Este valor tem múltiplos grupos de preço - use a aba "Edição por Grupos"
              </span>
            )}
            {!value.hasMultiplePriceGroups && !hasEffectiveChange(value) && !value.isNew && (
              <span className="text-yellow-300 block">
                ⚠️ Nenhuma mudança detectada - altere o nome, preço ou ordem
              </span>
            )}
            {!value.isNew && value.newName !== value.originalName && (
              <span className="text-blue-300 block">
                🔄 "{value.originalName}" → "{value.newName}"
              </span>
            )}
            {Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01 && (
              <span className="text-green-300 block">
                💰 Variant Price: {value.originalExtraPrice > 0
                  ? `R$ ${value.originalExtraPrice.toFixed(2)} → R$ ${value.extraPrice.toFixed(2)}`
                  : `+R$ ${value.extraPrice.toFixed(2)}`
                }
              </span>
            )}
            {value.isNew && value.newName.trim() && (
              <span className="text-yellow-300 block">
                ✨ Novo valor será criado: "{value.newName}"
              </span>
            )}
            <span className="text-cyan-300 block">
              🚀 Baseado nos preços das suas variantes
            </span>
          </div>
        )}
      </div>
    );
  }, [handleValueChange, handleRemoveValue, handleDragStart, handleDragOver, handleDrop, hasEffectiveChange]);

  if (!analysis) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Edit3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg mb-2">Análise não carregada</p>
        <p className="text-sm">Execute uma análise de variantes para começar</p>
        <div className="mt-4 p-4 bg-gray-800 rounded-lg text-left text-xs">
          <p className="font-bold">🔍 Debug Info:</p>
          <p>window.allShopifyProducts: {window.allShopifyProducts?.length || 0} produtos</p>
          <p>localStorage products: {!!localStorage.getItem('shopify_all_products') ? 'Sim' : 'Não'}</p>
        </div>
      </div>
    );
  }

  if (analysis && Object.keys(analysis.optionsUsed || {}).length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Edit3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg mb-2">Nenhuma opção encontrada para análise</p>
        <p className="text-sm">Os produtos selecionados não possuem variants com opções válidas</p>
        <div className="mt-4 p-4 bg-gray-800 rounded-lg text-left text-xs">
          <p className="font-bold">🔍 Debug da Análise:</p>
          <p>Produtos analisados: {analysis.productsAnalyzed || 0}</p>
          <p>Total de variants: {analysis.totalVariants || 0}</p>
          <p>Produtos com variants: {analysis.debugInfo?.productsWithVariants || 0}</p>
          <p>Produtos com options: {analysis.debugInfo?.productsWithOptions || 0}</p>
          <p>Variants processadas: {analysis.debugInfo?.totalVariantsProcessed || 0}</p>
          <p>Opções encontradas: [{analysis.debugInfo?.optionsFound?.join(', ') || 'Nenhuma'}]</p>
        </div>
      </div>
    );
  }

  const hasMultipleGroups = hasMultiplePriceGroups(analysis);

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="text-center space-y-3">
          {analysis?.totalVariants && analysis?.productsAnalyzed && (
            <Badge className="bg-blue-900 text-blue-300 text-sm px-3 py-1">
              📊 {analysis.totalVariants} variantes analisadas de {analysis.productsAnalyzed} produtos
            </Badge>
          )}
          {pendingChangesCount > 0 && (
            <Badge className="bg-orange-900 text-orange-300 text-sm px-3 py-1">
              {pendingChangesCount} alterações pendentes • Processamento Automático
            </Badge>
          )}
          {hasMultipleGroups && (
            <Badge className="bg-yellow-900 text-yellow-300 text-sm px-3 py-1">
              <AlertTriangle className="w-4 h-4 mr-1" />
              Múltiplos grupos de preço detectados
            </Badge>
          )}
        </div>

        {hasMultipleGroups && (
          <Card className="bg-yellow-900/20 border-yellow-600/50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                <div className="space-y-2">
                  <h3 className="text-yellow-300 font-semibold">Diferentes preços extras detectados</h3>
                  <p className="text-yellow-200/80 text-sm">
                    Foram detectados valores de variantes com o mesmo nome mas com preços extras diferentes entre os produtos analisados.
                    Use as abas abaixo para escolher como deseja editar:
                  </p>
                  <ul className="text-yellow-200/80 text-sm space-y-1 ml-4">
                    <li>• <strong>Edição Unificada:</strong> Para valores sem conflito de preços</li>
                    <li>• <strong>Edição por Grupos:</strong> Para valores com múltiplos preços extras</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {hasMultipleGroups ? (
          <Tabs value={editMode} onValueChange={setEditMode} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-gray-800">
  <TabsTrigger 
    value="unified" 
    className="text-white hover:text-white data-[state=active]:bg-orange-600 data-[state=active]:text-white transition-colors"
  >
    <Edit3 className="w-4 h-4 mr-2 text-white" />
    Edição Unificada
  </TabsTrigger>
  <TabsTrigger 
    value="grouped" 
    className="text-white hover:text-white data-[state=active]:bg-orange-600 data-[state=active]:text-white transition-colors"
  >
    <Layers className="w-4 h-4 mr-2 text-white" />
    Edição por Grupos
  </TabsTrigger>
</TabsList>

            <TabsContent value="unified" className="space-y-4">
              {Object.entries(variantSettings).map(([optionName, option]) => (
                <Card key={optionName} className="bg-gray-800 border-gray-700">
                  <CardHeader 
                    className="cursor-pointer hover:bg-gray-750 transition-colors"
                    onClick={() => toggleExpanded(optionName)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Tag className="w-5 h-5 text-orange-400" />
                        <CardTitle className="text-lg text-white">
                          {option.titleEnabled ? option.newTitle : option.originalTitle}
                        </CardTitle>
                        <Badge className="bg-gray-700 text-gray-300">
                          {option.productCount} produtos
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        {expandedOptions[optionName] ? (
                          <ChevronUp className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  {expandedOptions[optionName] && (
                    <CardContent className="space-y-6">
                      <div className="bg-gray-700/50 rounded-lg p-4">
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              id={`title_${optionName}`}
                              checked={option.titleEnabled}
                              onCheckedChange={(checked) => 
                                handleTitleChange(optionName, 'titleEnabled', checked)
                              }
                              className="border-gray-600"
                            />
                            <Label
                              htmlFor={`title_${optionName}`}
                              className={`text-sm font-semibold cursor-pointer ${
                                option.titleEnabled ? 'text-white' : 'text-gray-400'
                              }`}
                            >
                              Renomear título da opção
                            </Label>
                          </div>
                          {option.titleEnabled && (
                            <div className="ml-6 space-y-2">
                              <Label className="text-xs text-gray-400">Novo título</Label>
                              <Input
                                value={option.newTitle}
                                onChange={(e) => handleTitleChange(optionName, 'newTitle', e.target.value)}
                                placeholder={`Ex: ${optionName === 'Cor' ? 'Color' : 
                                                  optionName === 'Tamanho' ? 'Size' : 'New Name'}`}
                                className="bg-white text-black border-gray-600 focus:border-orange-500"
                              />
                              <p className="text-xs text-gray-500">
                                Afetará {option.productCount} produtos • Será aplicado automaticamente
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {option.categorizedValues && Object.entries(option.categorizedValues).map(([categoryKey, categoryData]) => (
                        <div key={categoryKey} className={`rounded-lg border-2 ${categoryData.color}`}>
                          <div className="p-4">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-2">
                                <categoryData.icon className="w-5 h-5 text-white" />
                                <Label className="text-sm font-semibold text-white">
                                  {categoryData.title}
                                </Label>
                                <Badge className="bg-white/20 text-white text-xs">
                                  {categoryData.values.length} valores
                                </Badge>
                              </div>
                              <Button
                                type="button"
                                onClick={() => handleAddValue(optionName, categoryKey)}
                                className="bg-green-600 hover:bg-green-700 text-xs px-3 py-1"
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                Criar Valor
                              </Button>
                            </div>

                            <div className="space-y-2">
                              {Array.isArray(categoryData.values) && categoryData.values.map((value, index) => 
                                renderValueEditor(optionName, categoryKey, value, index)
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  )}
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="grouped" className="space-y-4">
              {Object.entries(priceGroupSettings).length > 0 ? (
                Object.entries(priceGroupSettings).map(([groupKey, group]) => (
                  <Card key={groupKey} className="bg-gray-800 border-gray-700">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={group.enabled}
                              onCheckedChange={(checked) =>
                                handlePriceGroupChange(groupKey, 'enabled', checked)
                              }
                              className="border-gray-600"
                            />
                            <div>
                              <h4 className="text-white font-semibold">
                                {group.optionName}: {group.valueName}
                              </h4>
                              <p className="text-gray-400 text-sm">
                                {group.productCount} produtos com preço extra de R$ {group.originalExtraPrice.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        {group.enabled && (
                          <div className="grid grid-cols-2 gap-4 ml-7">
                            <div>
                              <Label className="text-xs text-gray-400">Novo nome</Label>
                              <Input
                                value={group.newName}
                                onChange={(e) =>
                                  handlePriceGroupChange(groupKey, 'newName', e.target.value)
                                }
                                placeholder={group.valueName}
                                className="bg-white text-black border-gray-600 focus:border-orange-500"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-400">Novo preço extra (R$)</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-500" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={group.extraPrice}
                                  onChange={(e) => {
                                    const numericValue = parseFloat(e.target.value) || 0;
                                    handlePriceGroupChange(groupKey, 'extraPrice', numericValue);
                                  }}
                                  placeholder="0.00"
                                  className="bg-white text-black border-gray-600 focus:border-orange-500 pl-6"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {group.products && group.products.length > 0 && (
                          <div className="ml-7 p-2 bg-gray-900 rounded text-xs">
                            <p className="text-gray-400 mb-1">Produtos afetados:</p>
                            <ul className="text-gray-500">
                              {group.products.slice(0, 3).map((product, idx) => (
                                <li key={idx}>• {product.productTitle}</li>
                              ))}
                              {group.products.length > 3 && (
                                <li>• ...e mais {group.products.length - 3} produtos</li>
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="bg-gray-800 border-gray-700">
                  <CardContent className="p-8 text-center">
                    <p className="text-gray-400">Nenhum grupo de preço múltiplo detectado</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-4">
            {Object.entries(variantSettings).map(([optionName, option]) => (
              <Card key={optionName} className="bg-gray-800 border-gray-700">
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-750 transition-colors"
                  onClick={() => toggleExpanded(optionName)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Tag className="w-5 h-5 text-orange-400" />
                      <CardTitle className="text-lg text-white">
                        {option.titleEnabled ? option.newTitle : option.originalTitle}
                      </CardTitle>
                      <Badge className="bg-gray-700 text-gray-300">
                        {option.productCount} produtos
                      </Badge>
                      {option.categorizedValues && (
                        <Badge className="bg-blue-900 text-blue-300">
                          {Object.keys(option.categorizedValues).length} categorias
                        </Badge>
                      )}
                      {option.totalVariantsAnalyzed > 0 && (
                        <Badge className="bg-purple-900 text-purple-300 text-xs">
                          {option.totalVariantsAnalyzed} variantes
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {(option.titleEnabled || (option.categorizedValues && 
                        Object.values(option.categorizedValues).some(cat => 
                          cat.orderChanged || (Array.isArray(cat.values) && 
                          cat.values.some(v => v && v.enabled && hasEffectiveChange(v)))))) && (
                        <Badge className="bg-orange-900 text-orange-300">
                          Modificado
                        </Badge>
                      )}
                      {expandedOptions[optionName] ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                </CardHeader>

                {expandedOptions[optionName] && (
                  <CardContent className="space-y-6">
                    <div className="bg-gray-700/50 rounded-lg p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            id={`title_${optionName}`}
                            checked={option.titleEnabled}
                            onCheckedChange={(checked) => 
                              handleTitleChange(optionName, 'titleEnabled', checked)
                            }
                            className="border-gray-600"
                          />
                          <Label
                            htmlFor={`title_${optionName}`}
                            className={`text-sm font-semibold cursor-pointer ${
                              option.titleEnabled ? 'text-white' : 'text-gray-400'
                            }`}
                          >
                            Renomear título da opção
                          </Label>
                        </div>
                        {option.titleEnabled && (
                          <div className="ml-6 space-y-2">
                            <Label className="text-xs text-gray-400">Novo título</Label>
                            <Input
                              value={option.newTitle}
                              onChange={(e) => handleTitleChange(optionName, 'newTitle', e.target.value)}
                              placeholder={`Ex: ${optionName === 'Cor' ? 'Color' : 
                                                optionName === 'Tamanho' ? 'Size' : 'New Name'}`}
                              className="bg-white text-black border-gray-600 focus:border-orange-500"
                            />
                            <p className="text-xs text-gray-500">
                              Afetará {option.productCount} produtos • Será aplicado automaticamente
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {option.categorizedValues && Object.entries(option.categorizedValues).map(([categoryKey, categoryData]) => (
                      <div key={categoryKey} className={`rounded-lg border-2 ${categoryData.color}`}>
                        <div className="p-4">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <categoryData.icon className="w-5 h-5 text-white" />
                              <Label className="text-sm font-semibold text-white">
                                {categoryData.title}
                              </Label>
                              <Badge className="bg-white/20 text-white text-xs">
                                {categoryData.values.length} valores
                              </Badge>
                              {categoryData.orderChanged && (
                                <Badge className="bg-yellow-900 text-yellow-300 text-xs">
                                  Ordem alterada
                                </Badge>
                              )}
                            </div>
                            <Button
                              type="button"
                              onClick={() => handleAddValue(optionName, categoryKey)}
                              className="bg-green-600 hover:bg-green-700 text-xs px-3 py-1"
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Criar Valor
                            </Button>
                          </div>

                          <div className="space-y-2">
                            {Array.isArray(categoryData.values) && categoryData.values.map((value, index) => 
                              renderValueEditor(optionName, categoryKey, value, index)
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}

        {pendingChangesCount === 0 && (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-4">
              <div className="text-gray-400 text-sm text-center py-4">
                Habilite e modifique pelo menos um campo de variante para aplicar alterações.
              </div>
            </CardContent>
          </Card>
        )}

        {showSummary && pendingChangesCount > 0 && (
          <Card className="bg-gray-900 border-orange-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-orange-400" />
                Alterações que serão aplicadas automaticamente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center mb-4">
                {editMode === 'grouped' ? (
                  <div className="bg-yellow-900/50 rounded-lg p-3 col-span-4">
                    <div className="text-2xl font-bold text-yellow-300">{getChangeSummary.priceGroupChanges}</div>
                    <div className="text-sm text-yellow-200">Grupos de Preço a Modificar</div>
                  </div>
                ) : (
                  <>
                    <div className="bg-blue-900/50 rounded-lg p-3">
                      <div className="text-2xl font-bold text-blue-300">{getChangeSummary.titleChanges}</div>
                      <div className="text-sm text-blue-200">Títulos a Alterar</div>
                    </div>
                    <div className="bg-orange-900/50 rounded-lg p-3">
                      <div className="text-2xl font-bold text-orange-300">{getChangeSummary.valueChanges}</div>
                      <div className="text-sm text-orange-200">Valores a Modificar</div>
                    </div>
                    <div className="bg-green-900/50 rounded-lg p-3">
                      <div className="text-2xl font-bold text-green-300">{getChangeSummary.newValues}</div>
                      <div className="text-sm text-green-200">Valores a Criar</div>
                    </div>
                    <div className="bg-purple-900/50 rounded-lg p-3">
                      <div className="text-2xl font-bold text-purple-300">{getChangeSummary.orderChanges}</div>
                      <div className="text-sm text-purple-200">Opções com Ordem Alterada</div>
                    </div>
                  </>
                )}
              </div>

              <div className="bg-green-900/20 border border-green-600 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Edit3 className="w-4 h-4 text-green-400" />
                  <span className="text-green-300 font-semibold">Processamento com Dados das Variantes</span>
                </div>
                <p className="text-green-200 text-sm">
                  ✅ Preços extras extraídos dos dados das suas variantes<br />
                  📊 Análise de {analysis?.totalVariants || 0} variantes de {analysis?.productsAnalyzed || 0} produtos<br />
                  💰 Cálculo baseado na diferença entre preços de variantes<br />
                  🔄 Atualizará "Variant Price" + "Compare At Price" com base nos dados
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {pendingChangesCount > 0 && (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-white text-lg">Aplicar Alterações</h3>
                  <p className="text-sm text-gray-400">{pendingChangesCount} alteração(ões) pronta(s) para serem aplicadas</p>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    onClick={handleScheduleTask}
                    disabled={isLoading}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
                  >
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    Agendar Tarefa
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-semibold"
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
              </div>
            </CardContent>
          </Card>
        )}
      </form>

      <ScheduleModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        taskType="variant_management"
        taskData={getTaskData()}
        onScheduleSuccess={handleScheduleSuccess}
      />
    </>
  );
}