// Mocks do Firebase para testes
import { vi } from 'vitest';

// Mock do Firestore
export const mockFirestore = {
  collections: new Map(),
  documents: new Map(),
  
  reset() {
    this.collections.clear();
    this.documents.clear();
  },
  
  getCollection(name) {
    if (!this.collections.has(name)) {
      this.collections.set(name, new Map());
    }
    return this.collections.get(name);
  },
  
  getDoc(id) {
    return this.documents.get(id) || null;
  },
  
  setDoc(id, data) {
    this.documents.set(id, { id, ...data });
    return Promise.resolve();
  },
  
  deleteDoc(id) {
    this.documents.delete(id);
    return Promise.resolve();
  }
};

// Mock de Timestamp
export const mockTimestamp = {
  now: () => ({
    toDate: () => new Date(),
    seconds: Math.floor(Date.now() / 1000),
    nanoseconds: 0
  }),
  fromDate: (date) => ({
    toDate: () => date,
    seconds: Math.floor(date.getTime() / 1000),
    nanoseconds: 0
  })
};

// Mock das funções do Firestore
export const mockCollection = vi.fn((db, collectionName) => {
  const collection = mockFirestore.getCollection(collectionName);
  return {
    name: collectionName,
    id: collectionName,
    _docs: collection
  };
});

export const mockDoc = vi.fn((db, collectionName, docId) => {
  return {
    id: docId,
    path: `${collectionName}/${docId}`,
    collection: collectionName
  };
});

export const mockAddDoc = vi.fn(async (collectionRef, data) => {
  const id = data.id || `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const { id: _, ...dataWithoutId } = data;
  const docData = { id, ...dataWithoutId };
  const collection = mockFirestore.getCollection(collectionRef.name || collectionRef.id);
  collection.set(id, docData);
  mockFirestore.documents.set(id, docData);
  return { id };
});

export const mockUpdateDoc = vi.fn(async (docRef, data) => {
  const docId = docRef.id;
  const existing = mockFirestore.getDoc(docId);
  if (existing) {
    const updated = { ...existing, ...data };
    const collection = mockFirestore.getCollection(docRef.collection);
    if (collection) {
      collection.set(docId, updated);
    }
    mockFirestore.documents.set(docId, updated);
    return Promise.resolve();
  }
  return Promise.reject(new Error('Document not found'));
});

export const mockDeleteDoc = vi.fn(async (docRef) => {
  const docId = docRef.id;
  const collection = mockFirestore.getCollection(docRef.collection);
  collection.delete(docId);
  mockFirestore.documents.delete(docId);
  return Promise.resolve();
});

export const mockGetDoc = vi.fn(async (docRef) => {
  const docId = docRef.id;
  const docData = mockFirestore.getDoc(docId);
  return {
    exists: () => !!docData,
    id: docId,
    data: () => docData ? { ...docData } : undefined
  };
});

export const mockQuery = vi.fn((collectionRef, ...constraints) => {
  return {
    collection: collectionRef,
    constraints
  };
});

export const mockWhere = vi.fn((field, operator, value) => {
  return { field, operator, value, type: 'where' };
});

export const mockOnSnapshot = vi.fn((queryRef, onNext, onError) => {
  // Simula snapshot inicial
  const collection = mockFirestore.getCollection(queryRef.collection.name || queryRef.collection.id);
  const docs = Array.from(collection.values()).map(data => ({
    id: data.id,
    data: () => ({ ...data })
  }));
  
  const snapshot = {
    docs,
    empty: docs.length === 0,
    size: docs.length
  };
  
  if (onNext) {
    onNext(snapshot);
  }
  
  // Retorna função unsubscribe
  return () => {};
});

export const mockSetDoc = vi.fn(async (docRef, data) => {
  const docId = docRef.id;
  const docData = { id: docId, ...data };
  const collection = mockFirestore.getCollection(docRef.collection);
  collection.set(docId, docData);
  mockFirestore.documents.set(docId, docData);
  return Promise.resolve();
});

// Mock do Auth
export const mockAuth = {
  currentUser: null,
  
  reset() {
    this.currentUser = null;
  }
};

export const mockSignInWithEmailAndPassword = vi.fn(async (auth, email, password) => {
  mockAuth.currentUser = {
    uid: 'mock-uid',
    email: email,
    displayName: 'Test User'
  };
  return {
    user: mockAuth.currentUser
  };
});

export const mockCreateUserWithEmailAndPassword = vi.fn(async (auth, email, password) => {
  mockAuth.currentUser = {
    uid: 'mock-uid-new',
    email: email,
    displayName: 'New User'
  };
  return {
    user: mockAuth.currentUser
  };
});

export const mockSignOut = vi.fn(async () => {
  mockAuth.currentUser = null;
  return Promise.resolve();
});

export const mockOnAuthStateChanged = vi.fn((auth, callback) => {
  if (callback) {
    callback(mockAuth.currentUser);
  }
  return () => {};
});

export const mockSignInWithPopup = vi.fn(async (auth, provider) => {
  mockAuth.currentUser = {
    uid: 'mock-google-uid',
    email: 'test@google.com',
    displayName: 'Google User'
  };
  return {
    user: mockAuth.currentUser
  };
});

