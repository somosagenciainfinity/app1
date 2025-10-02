import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  FileText, 
  Download, 
  Upload,
  FileSpreadsheet,
  Eye,
  Save,
  Loader2,
  Check,
  X,
  AlertTriangle
} from "lucide-react";
import { exportImagesCSV } from "@/api/functions";
import { importImagesCSV } from "@/api/functions";

// Modal de progresso para CSV
const CSVProgressModal = ({ operation, isOpen, onClose }) => {
  if (!isOpen || !operation) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {operation.status === "completed" ? (
              <Check className="w-6 h-6 text-green-400" />
            ) : (
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
            )}
            {operation.type}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {operation.progress?.processed || 0} de {operation.progress?.total || 0} processadas
              </span>
              <Badge className="bg-blue-900/30 text-blue-300">
                CSV Import
              </Badge>
            </div>
            
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div 
                className="bg-blue-500 h-3 rounded-full transition-all"
                style={{ 
                  width: `${operation.progress?.total > 0 ? 
                    (operation.progress.processed / operation.progress.total) * 100 : 0}%` 
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">
                {operation.progress?.successful || 0}
              </div>
              <div className="text-xs text-gray-400">Atualizados</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">
                {operation.progress?.failed || 0}
              </div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-gray-400">
                {operation.progress?.unchanged || 0}
              </div>
              <div className="text-xs text-gray-400">Inalterados</div>
            </div>
          </div>

          {operation.status === "completed" && (
            <div className="p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <p className="text-green-300 font-medium">
                ✅ Importação CSV concluída!
              </p>
              <p className="text-green-200 text-sm mt-1">
                Todas as alterações foram sincronizadas com sua loja Shopify.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white">
              {operation.status === "completed" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Modal de confirmação estilizado
const ConfirmModal = ({ isOpen, onConfirm, onCancel, title, message, type = "warning" }) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case "success":
        return <Check className="w-8 h-8 text-green-400" />;
      case "warning":
        return <AlertTriangle className="w-8 h-8 text-yellow-400" />;
      case "error":
        return <X className="w-8 h-8 text-red-400" />;
      default:
        return <FileText className="w-8 h-8 text-blue-400" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4 mb-6">
            {getIcon()}
            <div className="flex-1">
              <h3 className="text-white text-lg font-semibold mb-2">{title}</h3>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{message}</p>
            </div>
          </div>
          
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onCancel} className="border-gray-600 text-gray-300">
              Cancelar
            </Button>
            <Button onClick={onConfirm} className="bg-orange-600 hover:bg-orange-700 text-white">
              Confirmar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function AltTextCSVTab({ images, connection }) {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState({});
  const [currentOperation, setCurrentOperation] = useState(null);
  const [previewData, setPreviewData] = useState(null);

  // Exportar CSV
  const handleExportCSV = async () => {
    if (images.length === 0) {
      setConfirmAction({
        title: "Nenhuma Imagem Selecionada",
        message: "Use os filtros globais para selecionar as imagens que deseja exportar.",
        type: "warning"
      });
      setShowConfirmModal(true);
      return;
    }

    setIsExporting(true);
    try {
      console.log(`📊 Exportando ${images.length} imagens para CSV`);
      
      const response = await exportImagesCSV({ images });
      
      if (response.status === 200) {
        // Baixar arquivo CSV
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `imagens-alt-text-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        
        console.log('✅ CSV exportado com sucesso');
      } else {
        throw new Error('Erro na exportação');
      }
    } catch (error) {
      console.error('❌ Erro na exportação:', error);
      setConfirmAction({
        title: "Erro na Exportação",
        message: `Não foi possível exportar o CSV: ${error.message}`,
        type: "error"
      });
      setShowConfirmModal(true);
    } finally {
      setIsExporting(false);
    }
  };

  // Preview do CSV antes de importar
  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    
    try {
      const text = await file.text();
      const lines = text.trim().split('\n');
      
      // Preview das primeiras 5 linhas
      const preview = lines.slice(0, 6).map(line => {
        const values = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
              current += '"';
              i++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (char === ',' && !inQuotes) {
            values.push(current);
            current = '';
          } else {
            current += char;
          }
        }
        values.push(current);
        return values;
      });
      
      setPreviewData({
        headers: preview[0],
        rows: preview.slice(1),
        totalRows: lines.length - 1
      });
    } catch (error) {
      console.error('Erro ao ler arquivo:', error);
    }
  };

  // Importar CSV (dry run primeiro)
  const handlePreviewImport = async () => {
    if (!selectedFile) return;

    setIsImporting(true);
    try {
      const csvData = await selectedFile.text();
      
      const response = await importImagesCSV({
        csvData,
        connection,
        dryRun: true
      });

      if (response.status === 200 && response.data.success) {
        setConfirmAction({
          title: "Preview da Importação",
          message: `Preview concluído:\n\n✅ ${response.data.stats.successful} serão atualizados\n❌ ${response.data.stats.failed} com erro\n⚪ ${response.data.stats.unchanged} inalterados\n\nDeseja prosseguir com a importação real?`,
          type: "success"
        });
        setShowConfirmModal(true);
      } else {
        throw new Error(response.data?.message || 'Erro no preview');
      }
    } catch (error) {
      console.error('❌ Erro no preview:', error);
      setConfirmAction({
        title: "Erro no Preview",
        message: `Não foi possível fazer o preview: ${error.message}`,
        type: "error"
      });
      setShowConfirmModal(true);
    } finally {
      setIsImporting(false);
    }
  };

  // Importação real
  const handleRealImport = async () => {
    if (!selectedFile) return;

    setShowConfirmModal(false);
    setIsImporting(true);

    const operation = {
      id: `csv-import-${Date.now()}`,
      type: "Importação CSV",
      status: "processing",
      progress: {
        total: previewData?.totalRows || 0,
        processed: 0,
        successful: 0,
        failed: 0,
        unchanged: 0
      }
    };

    setCurrentOperation(operation);
    setShowProgressModal(true);

    try {
      const csvData = await selectedFile.text();
      
      const response = await importImagesCSV({
        csvData,
        connection,
        dryRun: false
      });

      if (response.status === 200 && response.data.success) {
        operation.status = "completed";
        operation.progress = {
          total: response.data.stats.processed,
          processed: response.data.stats.processed,
          successful: response.data.stats.successful,
          failed: response.data.stats.failed,
          unchanged: response.data.stats.unchanged
        };
        setCurrentOperation({...operation});
        console.log('✅ Importação CSV concluída');
      } else {
        throw new Error(response.data?.message || 'Erro na importação');
      }
    } catch (error) {
      console.error('❌ Erro na importação:', error);
      operation.status = "failed";
      operation.error = error.message;
      setCurrentOperation({...operation});
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Exportação CSV */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-green-400" />
            Exportar para CSV
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-300 text-sm leading-relaxed">
            Exporte os dados das imagens filtradas para um arquivo CSV. Edite os textos alternativos no Excel/Google Sheets e importe de volta.
          </p>
          
          <div className="flex items-center justify-between p-4 bg-green-900/20 rounded-lg border border-green-600/30">
            <div>
              <div className="font-medium text-green-300 mb-1">
                📊 Dados Disponíveis para Exportação
              </div>
              <div className="text-sm text-green-200">
                ID da imagem • Dados do produto • Variantes • Alt-text atual
              </div>
            </div>
            <Button
              onClick={handleExportCSV}
              disabled={isExporting || images.length === 0}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Exportar CSV ({images.length} imagens)
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Importação CSV */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-400" />
            Importar CSV
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-300 text-sm leading-relaxed">
            Importe um arquivo CSV com os novos textos alternativos. O sistema irá atualizar apenas as imagens que tiverem a coluna "new_alt_text" preenchida.
          </p>

          <div className="space-y-4">
            <div>
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="bg-gray-800 border-gray-600 text-white"
              />
            </div>

            {previewData && (
              <div className="p-4 bg-blue-900/20 rounded-lg border border-blue-600/30">
                <div className="flex items-center gap-2 mb-3">
                  <Eye className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-300 font-medium text-sm">
                    Preview do arquivo ({previewData.totalRows} linhas)
                  </span>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-400">
                        {previewData.headers.slice(0, 6).map((header, i) => (
                          <th key={i} className="text-left p-1 border-b border-gray-600">
                            {header.replace(/"/g, '')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.rows.slice(0, 3).map((row, i) => (
                        <tr key={i} className="text-gray-300">
                          {row.slice(0, 6).map((cell, j) => (
                            <td key={j} className="p-1 border-b border-gray-700 truncate max-w-24">
                              {cell.replace(/"/g, '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button
                onClick={handlePreviewImport}
                disabled={!selectedFile || isImporting}
                variant="outline"
                className="border-gray-600 text-gray-300"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview Importação
              </Button>
              
              <Button
                onClick={handleRealImport}
                disabled={!selectedFile || isImporting}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isImporting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Importar e Aplicar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Instruções */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-yellow-400" />
            Como Usar
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-300">
            <div className="flex items-start gap-2">
              <span className="bg-orange-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">1</span>
              <span>Use os filtros globais para selecionar as imagens desejadas</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-orange-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">2</span>
              <span>Exporte para CSV para obter todos os dados das imagens</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-orange-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">3</span>
              <span>Edite a coluna "new_alt_text" no Excel/Google Sheets</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-orange-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">4</span>
              <span>Importe o arquivo CSV editado de volta</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <ConfirmModal
        isOpen={showConfirmModal}
        title={confirmAction.title}
        message={confirmAction.message}
        type={confirmAction.type}
        onConfirm={confirmAction.title?.includes("Preview da Importação") ? handleRealImport : () => setShowConfirmModal(false)}
        onCancel={() => setShowConfirmModal(false)}
      />

      <CSVProgressModal
        operation={currentOperation}
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
      />

    </div>
  );
}