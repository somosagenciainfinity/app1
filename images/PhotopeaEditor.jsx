import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Image as ImageIcon, 
  Upload, 
  Download, 
  Loader2, 
  X,
  Scissors,
  Wand2
} from 'lucide-react';
import { uploadImageForProcessing } from '@/api/functions';
import { saveProcessedImage } from '@/api/functions';

export default function PhotopeaEditor({ isOpen, onClose, onImageProcessed }) {
  const [isLoading, setIsLoading] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [photopeaLoaded, setPhotopeaLoaded] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (isOpen && !photopeaLoaded) {
      loadPhotopea();
    }
  }, [isOpen, photopeaLoaded]);

  const loadPhotopea = () => {
    setIsLoading(true);
    
    // Configuração do Photopea para integração
    const photopeaConfig = {
      files: [],
      server: {
        url: '/api/saveProcessedImage',
        formats: ['png'],
      },
      script: `
        app.activeDocument.resizeImage(UnitValue(800, 'px'), null, 72, ResampleMethod.BICUBIC);
      `
    };

    const photopeaUrl = `https://www.photopea.com/#${encodeURIComponent(JSON.stringify(photopeaConfig))}`;
    
    if (iframeRef.current) {
      iframeRef.current.src = photopeaUrl;
      iframeRef.current.onload = () => {
        setPhotopeaLoaded(true);
        setIsLoading(false);
      };
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await uploadImageForProcessing(formData);
      
      if (response.data && response.data.success) {
        setCurrentImageUrl(response.data.imageUrl);
        
        // Carregar imagem no Photopea
        const photopeaConfig = {
          files: [response.data.imageUrl],
          server: {
            url: '/api/saveProcessedImage',
            formats: ['png'],
          }
        };
        
        const photopeaUrl = `https://www.photopea.com/#${encodeURIComponent(JSON.stringify(photopeaConfig))}`;
        
        if (iframeRef.current) {
          iframeRef.current.src = photopeaUrl;
        }
      }
    } catch (error) {
      console.error('Erro no upload:', error);
      alert('Erro ao fazer upload da imagem');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProcessed = () => {
    if (iframeRef.current) {
      iframeRef.current.contentWindow.postMessage('app.activeDocument.saveToOE("png")', '*');
    }
  };

  // Escutar mensagens do Photopea
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== 'https://www.photopea.com') return;
      
      if (event.data.type === 'saved') {
        onImageProcessed(event.data.url);
        onClose();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onImageProcessed, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-6xl h-[90vh] bg-gray-900 border-gray-700">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-400" />
            Editor de Imagens Photopea
          </CardTitle>
          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isLoading}
              />
              <Button 
                variant="outline" 
                disabled={isLoading}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                Carregar Imagem
              </Button>
            </div>
            
            <Button
              onClick={handleSaveProcessed}
              disabled={!currentImageUrl || isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Salvar Processada
            </Button>
            
            <Button 
              onClick={onClose}
              variant="ghost"
              className="text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="p-0 h-full">
          {isLoading && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Loader2 className="w-8 h-8 mx-auto mb-4 text-purple-400 animate-spin" />
                <p className="text-gray-300">Carregando Photopea...</p>
              </div>
            </div>
          )}
          
          <iframe
            ref={iframeRef}
            className={`w-full h-full border-0 ${isLoading ? 'hidden' : ''}`}
            title="Photopea Editor"
          />
        </CardContent>
      </Card>
    </div>
  );
}