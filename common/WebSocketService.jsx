class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect() {
    // Use a URL do Railway
    const wsUrl = 'wss://shopify-production-8bcd.up.railway.app/ws/images';
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('✅ WebSocket conectado');
        this.reconnectAttempts = 0;
      };
      
      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'image_update') {
          this.notifyListeners(data);
        }
      };
      
      this.ws.onerror = (error) => {
        console.error('❌ WebSocket erro:', error);
      };
      
      this.ws.onclose = () => {
        console.log('🔌 WebSocket desconectado');
        // Tentar reconectar
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          setTimeout(() => this.connect(), 5000);
        }
      };
    } catch (error) {
      console.error('Erro ao criar WebSocket:', error);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(data) {
    this.listeners.forEach(callback => callback(data));
  }
}

export const wsService = new WebSocketService();