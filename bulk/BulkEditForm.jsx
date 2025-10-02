
import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Edit3, Save, Loader2, Image, Code2, Eye, X, Tag, Calendar as CalendarIcon } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { format } from 'date-fns';
import ScheduleModal from "../common/ScheduleModal";
import PreOperationCheck from '../common/PreOperationCheck';
import { useUsageLimit } from '../hooks/useSubscription';
import { useSubscription } from '../hooks/useSubscription';

const FieldInput = React.memo(React.forwardRef(({ field, value, onChange, showHtmlView, onToggleHtmlView, quillModules, quillFormats }, ref) => {
    if (field.type === "rich-editor") {
        return (
            <div className="space-y-2">
                <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={onToggleHtmlView} className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600">
                        {showHtmlView ? <Eye className="w-4 h-4 mr-1" /> : <Code2 className="w-4 h-4 mr-1" />}
                        {showHtmlView ? 'Visual' : 'HTML'}
                    </Button>
                </div>
                {showHtmlView ? (
                    <Textarea value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder="Cole seu HTML aqui..." className="bg-gray-900 text-green-400 border-gray-600 focus:border-orange-500 font-mono text-sm" rows={8} />
                ) : (
                    <div className="bg-white rounded-lg">
                        <ReactQuill
                            ref={ref}
                            value={value || ""}
                            onChange={onChange}
                            modules={quillModules}
                            formats={quillFormats}
                            placeholder={field.placeholder}
                            style={{ minHeight: '150px' }}
                        />
                    </div>
                )}
            </div>
        );
    }
    if (field.type === "textarea") {
        return <Textarea value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500" rows={3} />;
    }
    if (field.type === "select") {
        return (
            <Select value={value || ""} onValueChange={onChange}>
                <SelectTrigger className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500">
                    <SelectValue placeholder={field.placeholder} />
                </SelectTrigger>
                <SelectContent className="bg-white text-black">
                    {field.options?.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        );
    }
    if (field.type === "checkbox") {
        return (
            <div className="flex items-center gap-2">
                <Checkbox checked={!!value} onCheckedChange={onChange} className="border-gray-600" />
                <span className="text-sm text-gray-300">{field.checkboxLabel}</span>
            </div>
        );
    }
    return (
        <Input
            type={field.type === "number" ? "text" : (field.type || "text")}
            value={value || ""}
            onChange={(e) => {
                let inputValue = e.target.value;
                if (field.type === "number") {
                    inputValue = inputValue.replace(/[^0-9.,]/g, '');
                    inputValue = inputValue.replace(',', '.');
                    const parts = inputValue.split('.');
                    if (parts.length > 2) {
                        inputValue = parts[0] + '.' + parts.slice(1).join('');
                    }
                }
                onChange(inputValue);
            }}
            placeholder={field.placeholder}
            className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500"
            inputMode={field.type === "number" ? "decimal" : "text"}
        />
    );
}));

const FieldItem = React.memo(({ field, isEnabled, onToggleEnable, value, onChange, showHtmlView, onToggleHtmlView, quillModules, quillFormats, quillRef, children }) => {
    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                <Checkbox id={`enable_${field.key}`} checked={isEnabled} onCheckedChange={onToggleEnable} className="border-gray-600" />
                <Label htmlFor={`enable_${field.key}`} className={`text-sm font-medium ${isEnabled ? 'text-white' : 'text-gray-400'}`}>
                    {field.label}
                </Label>
            </div>
            {isEnabled && (children ? children : (
                <FieldInput
                    ref={field.type === 'rich-editor' ? quillRef : null}
                    field={field}
                    value={value}
                    onChange={onChange}
                    showHtmlView={showHtmlView}
                    onToggleHtmlView={onToggleHtmlView}
                    quillModules={quillModules}
                    quillFormats={quillFormats}
                />
            ))}
        </div>
    );
});

export default function BulkEditForm({ 
    onOperationStart, 
    onScheduleTask, 
    selectedProducts = [],
    isProcessing, 
    onImageUpload, 
    connection,
    onCancel,
    onSuccess
}) {
    const [formData, setFormData] = useState({
        title: "", description: "", vendor: "", product_type: "", tags: "", status: "", price: "", compare_at_price: "", 
        inventory_quantity: "", sku: "", weight: "", track_inventory: false, seo_title: "", seo_description: "", 
        preserveExtraPrices: false, tagEditMode: "keep"
    });
    const [enabledFields, setEnabledFields] = useState({});
    const [showHtmlView, setShowHtmlView] = useState(false);
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [tagEditMode, setTagEditMode] = useState("keep");
    const [existingTagsForEditing, setExistingTagsForEditing] = useState([]);
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [selectedProductIds, setSelectedProductIds] = useState([]);
    const quillRef = useRef(null);

    const { incrementUsage, checkUsageLimit } = useUsageLimit();
    
    // ✅ NOVO: Hook de assinatura para verificar plano e admin
    const { subscription, isAdmin } = useSubscription();
    
    // ✅ NOVO: Verificar se pode agendar tarefas
    const canScheduleTasks = isAdmin || subscription?.plan_name === 'MASTER';

    const safeSelectedProducts = useMemo(() => {
        return Array.isArray(selectedProducts) ? selectedProducts : [];
    }, [selectedProducts]);

    useEffect(() => {
        if (safeSelectedProducts.length > 0) {
            const ids = safeSelectedProducts.map(p => p?.id ? String(p.id) : null).filter(Boolean);
            setSelectedProductIds(ids);
        } else {
            setSelectedProductIds([]);
        }
    }, [safeSelectedProducts]);

    const existingTagsInSelection = useMemo(() => {
        if (!safeSelectedProducts || safeSelectedProducts.length === 0) return [];
        const tagsSet = new Set();
        safeSelectedProducts.forEach(product => {
            if (product && product.tags && typeof product.tags === 'string') {
                product.tags.split(',').forEach(tag => {
                    const trimmedTag = tag.trim();
                    if (trimmedTag) tagsSet.add(trimmedTag);
                });
            }
        });
        return Array.from(tagsSet).sort((a, b) => a.localeCompare(b));
    }, [safeSelectedProducts]);

    useEffect(() => {
        setExistingTagsForEditing(existingTagsInSelection);
    }, [existingTagsInSelection]);

    const handleDeleteTagForEditing = (tagToDelete) => {
        setFormData(prev => {
            const currentTags = prev.tags ? prev.tags.split(',').map(t => t.trim()) : [];
            const newTags = currentTags.filter(t => t !== tagToDelete);
            return { ...prev, tags: newTags.join(', ') };
        });
    };

    const imageHandler = useCallback(() => {
    const input = document.createElement('input');
    input.setAttribute('type', 'file');
    input.setAttribute('accept', 'image/*');
    input.click();
    
    input.onchange = async () => {
        const file = input.files[0];
        if (file && onImageUpload) {
            const quill = quillRef.current?.getEditor();
            if (!quill) {
                console.error('❌ Editor Quill não encontrado');
                return;
            }
            
            const range = quill.getSelection(true);
            
            // Inserir mensagem de carregamento
            const loadingText = "Enviando imagem... ⏳";
            quill.insertText(range.index, loadingText);
            
            try {
                // Fazer upload
                console.log('📤 Iniciando upload para Shopify...');
                const url = await onImageUpload(file);
                
                if (url) {
                    console.log('✅ URL recebida:', url);
                    console.log('📍 Imagem armazenada no:', url.includes('cdn.shopify.com') ? 'Shopify CDN' : 'Servidor temporário');
                    
                    // Remover texto de carregamento
                    quill.deleteText(range.index, loadingText.length);
                    
                    // Inserir a imagem com tamanho original
                    quill.insertEmbed(range.index, 'image', url);
                    
                    // Adicionar quebra de linha após a imagem
                    quill.insertText(range.index + 1, '\n');
                    
                    // Mover cursor para depois da imagem
                    quill.setSelection(range.index + 2);
                    
                    console.log('✅ Imagem inserida no editor com qualidade original');
                } else {
                    console.error('❌ URL não retornada');
                    // Remover texto de carregamento se falhar
                    quill.deleteText(range.index, loadingText.length);
                    alert('Erro ao fazer upload da imagem. Tente novamente.');
                }
            } catch (error) {
                console.error('❌ Erro no upload:', error);
                // Remover texto de carregamento em caso de erro
                quill.deleteText(range.index, loadingText.length);
                alert(`Erro ao fazer upload: ${error.message}`);
            }
        }
    };
}, [onImageUpload]);

    const PriceInfoPopup = ({ isOpen, onClose }) => {
        if (!isOpen) return null;
        return (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
                <Card className="bg-gray-800 border-gray-700 w-full max-w-md relative">
                    <CardHeader>
                        <CardTitle className="text-lg text-white">Preservar Diferença de Preço</CardTitle>
                        <Button variant="ghost" size="icon" onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-800 h-8 w-8">
                            <X className="w-5 h-5" />
                        </Button>
                    </CardHeader>
                    <CardContent className="text-gray-300 text-sm space-y-4">
                        <p>Esta opção é crucial quando seus produtos têm variantes (ex: Tamanho, Cor) com preços diferentes.</p>
                        <div className="p-3 bg-gray-900/50 border border-gray-600 rounded-md">
                            <p className="font-semibold text-white">Exemplo Prático:</p>
                            <ul className="list-disc list-inside mt-2 space-y-1 text-gray-400">
                                <li>Camiseta P: <strong>R$50,00</strong> (preço base)</li>
                                <li>Camiseta G: <strong>R$55,00</strong> (preço base + R$5,00 extra)</li>
                            </ul>
                        </div>
                        <p>Se você alterar o preço base para <strong>R$60,00</strong> e marcar esta opção, o sistema inteligentemente recalcula:</p>
                        <ul className="list-disc list-inside space-y-1 text-gray-400">
                            <li>Nova Camiseta P: <strong>R$60,00</strong></li>
                            <li>Nova Camiseta G: <strong>R$65,00</strong> (R$60,00 + R$5,00 extra)</li>
                        </ul>
                        <p className="font-semibold text-orange-300">Ao fazer isso, você preserva a diferença de R$5,00, garantindo a consistência da sua estratégia de preços.</p>
                    </CardContent>
                </Card>
            </div>
        );
    };

    const handleFieldChange = useCallback((field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    }, []);

    const handleFieldEnable = useCallback((field, enabled) => {
        setEnabledFields(prev => ({ ...prev, [field]: enabled }));
    }, []);

    const handleToggleHtmlView = useCallback(() => {
        setShowHtmlView(prev => !prev);
    }, []);

    const quillModules = useMemo(() => ({
        toolbar: {
            container: [
                ['bold', 'italic', 'underline'],
                [{ 'align': [] }],
                ['image']
            ],
            handlers: {
                image: imageHandler,
            },
        },
    }), [imageHandler]);

    const quillFormats = useMemo(() => ['bold', 'italic', 'underline', 'align', 'image'], []);

    const fieldGroups = useMemo(() => [
        {
            title: "Informações Básicas",
            icon: Edit3,
            fields: [
                { key: "title", label: "Título", placeholder: "Novo título do produto" },
                { key: "description", label: "Descrição", type: "rich-editor", placeholder: "Descrição rica do produto com formatação..." },
                { key: "vendor", label: "Fornecedor", placeholder: "Nome do fornecedor" },
                { key: "product_type", label: "Tipo do Produto", placeholder: "Categoria do produto" },
                { key: "tags", label: "Tags", placeholder: "tag1, tag2, tag3" },
                { key: "status", label: "Status", type: "select", placeholder: "Selecionar status", options: [
                    { value: "active", label: "Ativo" },
                    { value: "draft", label: "Rascunho" },
                    { value: "archived", label: "Arquivado" }
                ]}
            ]
        },
        {
            title: "Preços e Estoque",
            icon: Edit3,
            fields: [
                { key: "price", label: "Preço", type: "number", placeholder: "0.00" },
                { key: "compare_at_price", label: "Preço de Comparação", type: "number", placeholder: "0.00" },
                { key: "preserveExtraPrices", label: "Preservar preços extras das variantes", type: "checkbox", checkboxLabel: "Soma o novo preço aos valores adicionais existentes nas variantes." },
                { key: "inventory_quantity", label: "Quantidade em Estoque", type: "number", placeholder: "0" },
                { key: "sku", label: "SKU", placeholder: "Código do produto" },
                { key: "weight", label: "Peso (g)", type: "number", placeholder: "0" },
                { key: "track_inventory", label: "Rastrear Estoque", type: "checkbox", checkboxLabel: "Ativar rastreamento de estoque" }
            ]
        },
        {
            title: "SEO",
            icon: Edit3,
            fields: [
                { key: "seo_title", label: "Título SEO", placeholder: "Título para mecanismos de busca" },
                { key: "seo_description", label: "Descrição SEO", type: "textarea", placeholder: "Descrição para mecanismos de busca" }
            ]
        }
    ], []);

    const operations = useMemo(() => {
        const ops = [];
        Object.keys(enabledFields).forEach(fieldKey => {
            if (enabledFields[fieldKey] && formData[fieldKey] !== undefined && formData[fieldKey] !== '') {
                const operation = { field: fieldKey, value: formData[fieldKey] };
                if (fieldKey === 'tags') {
                    operation.meta = { mode: tagEditMode };
                } else if (['price', 'compare_at_price', 'weight', 'inventory_quantity'].includes(fieldKey)) {
                    const numValue = parseFloat(String(formData[fieldKey]).replace(',', '.'));
                    if (!isNaN(numValue)) {
                        operation.value = numValue;
                    }
                } else if (fieldKey === 'track_inventory' || fieldKey === 'preserveExtraPrices') {
                    operation.value = !!formData[fieldKey];
                }
                ops.push(operation);
            }
        });
        return ops;
    }, [formData, enabledFields, tagEditMode]);

    const validateForm = useCallback(() => {
        return selectedProductIds.length > 0 && operations.length > 0;
    }, [selectedProductIds, operations]);

    // ✅ EXECUTAR DIRETAMENTE - SEM VERIFICAÇÕES
    const handleExecuteOperation = useCallback(async () => {
        if (!validateForm()) {
            alert('Por favor, selecione produtos e preencha pelo menos um campo');
            return;
        }

        try {
            // ✅ ADMINISTRADORES NÃO TÊM VERIFICAÇÃO DE LIMITE
            if (!isAdmin) {
                // Somente não-admins passam pela verificação
                if (selectedProductIds.length > 0) {
                    const { canProceed, limitMessage } = await checkUsageLimit(selectedProductIds.length);
                    if (!canProceed) {
                        alert(limitMessage || 'Você excedeu o limite de uso para esta operação no seu plano.');
                        return;
                    }
                    await incrementUsage(selectedProductIds.length);
                }
            } else {
                console.log('✅ Admin - Sem verificação de limite');
            }

            await onOperationStart({
                productIds: selectedProductIds,
                operations: operations,
            });
            
            setFormData({
                title: "", description: "", vendor: "", product_type: "", tags: "", status: "", price: "", compare_at_price: "", 
                inventory_quantity: "", sku: "", weight: "", track_inventory: false, seo_title: "", seo_description: "", 
                preserveExtraPrices: false,
            });
            setEnabledFields({});
            if (onSuccess) onSuccess();
        } catch (error) {
            console.error("Erro ao aplicar alterações:", error);
            alert('Erro ao processar: ' + error.message);
        }
    }, [validateForm, onOperationStart, selectedProductIds, operations, onSuccess, incrementUsage, checkUsageLimit, isAdmin]);

    const handleScheduleTask = useCallback(() => {
        if (!validateForm()) return;
        setShowScheduleModal(true);
    }, [validateForm]);

    const handleScheduleSuccess = useCallback((scheduleInfo) => {
        console.log('📅 Schedule Info recebido:', scheduleInfo);
        
        if (onScheduleTask) {
            const scheduledDate = scheduleInfo.scheduledDate || 
                                 scheduleInfo.scheduled_for || 
                                 scheduleInfo.dateTime || 
                                 scheduleInfo.date ||
                                 scheduleInfo.scheduledFor ||
                                 scheduleInfo.scheduledDateTime;
            
            if (!scheduledDate) {
                console.error('❌ Nenhuma data encontrada no scheduleInfo:', scheduleInfo);
                alert('Erro: Data de agendamento não encontrada');
                return;
            }
            
            onScheduleTask({
                productIds: selectedProductIds,
                operations: operations,
                scheduledDate: scheduledDate,
                taskName: scheduleInfo.name || scheduleInfo.taskName || `Edição em Massa - ${selectedProductIds.length} produtos`,
                priority: scheduleInfo.priority || 'medium',
                description: scheduleInfo.description || `Editar ${selectedProductIds.length} produtos com ${operations.length} operações`,
                notifications: scheduleInfo.notifications,
                notification_scheduled_for: scheduleInfo.notification_scheduled_for,
                task_info: scheduleInfo.task_info,
                estimated_duration: scheduleInfo.estimated_duration
            });
        }
        
        setShowScheduleModal(false);
    }, [onScheduleTask, selectedProductIds, operations]);

    const getTaskData = useCallback(() => {
        return {
            productIds: selectedProductIds,
            operations: operations,
            itemCount: selectedProductIds.length,
            taskType: 'bulk_edit',
            config: {
                productIds: selectedProductIds,
                operations: operations,
                itemCount: selectedProductIds.length,
                storeName: connection?.store_name,
                accessToken: connection?.access_token,
                settings: formData
            }
        };
    }, [selectedProductIds, operations, connection, formData]);

    const productsCount = safeSelectedProducts.length || 0;
    const operationsCount = operations?.length || 0;
    const hasValidProducts = productsCount > 0;
    const hasValidOperations = operationsCount > 0;

    return (
        <>
            <form className="space-y-6">
                <PriceInfoPopup isOpen={isPopupOpen} onClose={() => setIsPopupOpen(false)} />
                <style jsx>{`
                    .ql-toolbar { border-top: 1px solid #d1d5db !important; border-left: 1px solid #d1d5db !important; border-right: 1px solid #d1d5db !important; background: #f9fafb !important; }
                    .ql-container { border-bottom: 1px solid #d1d5db !important; border-left: 1px solid #d1d5db !important; border-right: 1px solid #d1d5db !important; background: white !important; color: black !important; }
                    .ql-editor { min-height: 120px !important; color: black !important; }
                    .ql-editor.ql-blank::before { color: #9ca3af !important; }
                `}</style>
                
                {fieldGroups.map((group) => (
                    <Card key={group.title} className="bg-gray-800 border-gray-700">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg text-white flex items-center gap-2">
                                <group.icon className="w-4 h-4 text-orange-400" />
                                {group.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {group.fields.map((field) => (
                                <React.Fragment key={field.key}>
                                    <FieldItem
                                        field={field}
                                        isEnabled={enabledFields[field.key] || false}
                                        onToggleEnable={(enabled) => handleFieldEnable(field.key, enabled)}
                                        value={formData[field.key]}
                                        onChange={(value) => handleFieldChange(field.key, value)}
                                        showHtmlView={showHtmlView}
                                        onToggleHtmlView={handleToggleHtmlView}
                                        quillModules={quillModules}
                                        quillFormats={quillFormats}
                                        quillRef={quillRef}
                                    >
                                        {field.key === 'tags' && enabledFields.tags && (
                                            <div className="p-4 border border-gray-700 rounded-md bg-gray-900/50 space-y-4">
                                                <Input
                                                    placeholder="Adicionar novas tags, separadas por vírgula..."
                                                    className="bg-white text-black border-gray-600"
                                                    value={formData.tags}
                                                    onChange={(e) => handleFieldChange('tags', e.target.value)}
                                                />

                                                {existingTagsInSelection.length > 0 && (
                                                    <div>
                                                        <Label className="text-gray-300 font-semibold">Tags existentes nos produtos selecionados:</Label>
                                                        <p className="text-xs text-gray-400 mb-2">As tags abaixo serão mantidas. Clique no 'X' para removê-las de todos os produtos selecionados.</p>
                                                        <div className="flex flex-wrap gap-2 mt-2">
                                                            {existingTagsInSelection.map((tag) => (
                                                                <Badge key={tag} variant="secondary" className="text-sm bg-gray-700 text-gray-200 pr-1">
                                                                    {tag}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteTagForEditing(tag)}
                                                                        className="ml-2 rounded-full hover:bg-red-500/50 p-0.5"
                                                                        aria-label={`Remover tag ${tag}`}
                                                                    >
                                                                        <X className="w-3 h-3" />
                                                                    </button>
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                <RadioGroup value={tagEditMode} onValueChange={setTagEditMode} className="space-y-2 pt-2">
                                                    <div className="flex items-center space-x-2">
                                                        <RadioGroupItem value="keep" id="r-keep" className="border-gray-600 text-orange-500" />
                                                        <Label htmlFor="r-keep" className="text-gray-300">Manter tags existentes (adicionar as novas)</Label>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <RadioGroupItem value="replace" id="r-replace" className="border-gray-600 text-orange-500" />
                                                        <Label htmlFor="r-replace" className="text-gray-300">Substituir tags existentes pelas novas</Label>
                                                    </div>
                                                </RadioGroup>
                                            </div>
                                        )}
                                    </FieldItem>
                                    {field.key === 'preserveExtraPrices' && enabledFields[field.key] && (
                                        <div className="pl-8 text-xs text-gray-400 mt-2">
                                            <span className="leading-relaxed">Marque a caixa acima para manter a diferença de preço que já existe entre as variantes.</span>
                                            <button type="button" onClick={() => setIsPopupOpen(true)} className="ml-1 text-orange-400 hover:text-orange-300 underline font-semibold">(Entenda)</button>
                                        </div>
                                    )}
                                </React.Fragment>
                            ))}
                        </CardContent>
                    </Card>
                ))}
            </form>

            {/* ✅ CARD INFERIOR - BOTÕES DIRETOS SEM WRAPPERS */}
            <Card className="mt-6 bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                    {!(hasValidProducts && hasValidOperations) ? (
                        // ✅ ESTADO VAZIO - Imagem 2
                        <div className="text-center py-8">
                            <p className="text-gray-400 text-base">
                                Habilite e preencha pelo menos um campo para aplicar alterações.
                            </p>
                        </div>
                    ) : (
                        // ✅ ESTADO COM CAMPOS PREENCHIDOS - Imagem 3
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-bold text-white text-xl">Aplicar Alterações</h3>
                                    <p className="text-sm text-gray-400 mt-1">
                                        {operationsCount} alteração(ões) pronta(s) para serem aplicadas
                                    </p>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                    {/* ✅ BOTÃO AGENDAR - Apenas MASTER ou ADMIN */}
                                    {canScheduleTasks && (
                                        <Button
                                            type="button"
                                            onClick={handleScheduleTask}
                                            disabled={isProcessing}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
                                        >
                                            <CalendarIcon className="w-4 h-4 mr-2" />
                                            Agendar Tarefa
                                        </Button>
                                    )}
                                    
                                    {/* ✅ BOTÃO DIRETO - SEM WRAPPERS */}
                                    <Button
                                        type="button"
                                        onClick={handleExecuteOperation}
                                        disabled={isProcessing}
                                        className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-semibold"
                                    >
                                        {isProcessing ? (
                                            <> <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processando... </>
                                        ) : (
                                            <> <Save className="w-5 h-5 mr-2" /> Aplicar Alterações </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <ScheduleModal
                isOpen={showScheduleModal}
                onClose={() => setShowScheduleModal(false)}
                taskType="bulk_edit"
                taskData={getTaskData()}
                onScheduleSuccess={handleScheduleSuccess}
            />
        </>
    );
}
