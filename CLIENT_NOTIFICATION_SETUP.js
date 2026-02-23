/**
 * CLIENT-SIDE SOCKET.IO NOTIFICATION IMPLEMENTATION GUIDE
 * 
 * This file shows how to set up notifications on the frontend
 * with real-time updates, sound alerts, and push notifications
 */

// ============================================
// 1. BASIC SOCKET.IO SETUP
// ============================================

import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5,
});

// When user logs in, emit their userId to socket
const handleUserLogin = (userId) => {
  socket.emit('user:join', userId);
};

// ============================================
// 2. NOTIFICATION SOUND SETUP
// ============================================

// Create an audio context for notifications
const notificationSound = new Audio('/path/to/notification-sound.mp3');

// Function to play sound
const playNotificationSound = () => {
  notificationSound.currentTime = 0;
  notificationSound.play();
};

// ============================================
// 3. LISTEN FOR NOTIFICATIONS
// ============================================

// Listen for general notifications (product added, orders for admin)
socket.on('notification', (notification) => {
  console.log('New notification:', notification);
  
  // Play sound if enabled
  if (notification.sound) {
    playNotificationSound();
  }
  
  // Show toast/alert notification
  showNotificationAlert(notification);
  
  // Handle different notification types
  if (notification.type === 'product:added') {
    handleProductAdded(notification);
  } else if (notification.type === 'order:created') {
    handleOrderCreated(notification);
  } else if (notification.type === 'order:statusChanged') {
    handleOrderStatusChanged(notification);
  }
});

// Listen for admin notifications (order status changes across all orders)
socket.on('notification:admin', (notification) => {
  console.log('Admin notification:', notification);
  
  if (notification.sound) {
    playNotificationSound();
  }
  
  showAdminNotificationAlert(notification);
});

// Listen for personal notifications (user-specific updates)
socket.on('notification', (notification) => {
  if (notification.personal) {
    console.log('Personal notification:', notification);
    
    if (notification.type === 'order:statusChanged') {
      updateUserOrderStatus(notification.order);
    } else if (notification.type === 'payment:statusChanged') {
      updatePaymentStatus(notification.order);
    }
  }
});

// ============================================
// 4. NOTIFICATION HANDLERS
// ============================================

const handleProductAdded = (notification) => {
  // Refresh product list or add new product to view
  console.log('New product added:', notification.product.name);
  // Add to product list, update UI, etc.
};

const handleOrderCreated = (notification) => {
  // Update orders list
  console.log('New order placed:', notification.order.id);
  // Add to orders list, update dashboard, etc.
};

const handleOrderStatusChanged = (notification) => {
  // Update specific order status
  console.log('Order status changed:', notification.order.newStatus);
  // Update order in UI
};

// ============================================
// 5. UI NOTIFICATION DISPLAY (Example using toast library)
// ============================================

import { showNotification } from 'your-toast-library'; // e.g., react-toastify, react-hot-toast

const showNotificationAlert = (notification) => {
  showNotification({
    title: notification.title,
    message: notification.message,
    type: getNotificationType(notification.type),
    duration: 5000,
  });
};

const showAdminNotificationAlert = (notification) => {
  showNotification({
    title: `[ADMIN] ${notification.title}`,
    message: notification.message,
    type: 'info',
    duration: 5000,
  });
};

const getNotificationType = (type) => {
  switch (type) {
    case 'product:added':
      return 'info';
    case 'order:created':
      return 'success';
    case 'order:statusChanged':
      return 'info';
    case 'payment:statusChanged':
      return 'success';
    default:
      return 'default';
  }
};

// ============================================
// 6. PUSH NOTIFICATIONS (Using Web Notifications API)
// ============================================

const requestNotificationPermission = () => {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
};

const showPushNotification = (notification) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(notification.title, {
      body: notification.message,
      icon: '/app-logo.png',
      badge: '/badge-icon.png',
      vibrate: [200, 100, 200],
    });
  }
};

// ============================================
// 7. REACT COMPONENT EXAMPLE
// ============================================

/*
import React, { useEffect, useState } from 'react';

export const NotificationProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Request notification permission on component mount
    requestNotificationPermission();

    socket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
      
      // Join user-specific room if logged in
      const userId = localStorage.getItem('userId');
      if (userId) {
        socket.emit('user:join', userId);
      }
    });

    socket.on('notification', (notification) => {
      console.log('Received notification:', notification);
      
      // Play sound
      if (notification.sound) {
        playNotificationSound();
      }
      
      // Show toast
      showNotificationAlert(notification);
      
      // Show push notification
      showPushNotification(notification);
    });

    socket.on('notification:admin', (notification) => {
      console.log('Admin notification:', notification);
      
      if (notification.sound) {
        playNotificationSound();
      }
      
      showAdminNotificationAlert(notification);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    return () => {
      socket.off('connect');
      socket.off('notification');
      socket.off('notification:admin');
      socket.off('disconnect');
    };
  }, []);

  return (
    <div>
      {children}
      <div style={{ position: 'fixed', top: 10, right: 10 }}>
        {isConnected ? (
          <span style={{ color: 'green' }}>● Connected</span>
        ) : (
          <span style={{ color: 'red' }}>● Disconnected</span>
        )}
      </div>
    </div>
  );
};

// Usage in App.tsx
// <NotificationProvider>
//   <App />
// </NotificationProvider>
*/

// ============================================
// 8. NOTIFICATION SOUND FILES
// ============================================

/*
Sources for free notification sounds:
- Pixabay: https://pixabay.com/sound-effects/
- Freesound: https://freesound.org/
- Notification Sounds: https://notificationsounds.com/

Example sound file setup in public folder:
/public/sounds/notification.mp3
*/

// ============================================
// 9. INSTALLATION & SETUP
// ============================================

/*
npm install socket.io-client

Configure CORS in your server if needed (frontend on different domain):
- The server already handles CORS: origin: "*"

For production, update CORS to your specific domain:
cors: {
  origin: "https://yourdomain.com",
  methods: ["GET", "POST"],
}
*/

export {
  socket,
  handleUserLogin,
  playNotificationSound,
  requestNotificationPermission,
  showPushNotification,
};
