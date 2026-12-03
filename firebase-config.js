/* ============================================================
   firebase-config.js  -  o ÚNICO lugar que conecta ao Firebase

   As 3 páginas (loja, sacola e painel) importam daqui. Se um dia
   precisar trocar a versão do Firebase ou algum dado do projeto,
   você muda SÓ este arquivo.

   Esta configuração NÃO é segredo: ela só diz "qual projeto".
   Quem protege os dados são as REGRAS do Firestore (veja regras-firestore.txt).
   ============================================================ */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCYs15Hr3YL2dt2xxWjDxj-EXGlopgvqoU",
  authDomain: "dna-moda-feminina.firebaseapp.com",
  projectId: "dna-moda-feminina",
  storageBucket: "dna-moda-feminina.firebasestorage.app",
  messagingSenderId: "566700884890",
  appId: "1:566700884890:web:18d6827756882f3d36f023"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);       // o armário de fichas (peças)
export const auth = getAuth(app);          // o porteiro (login)
export const storage = getStorage(app);    // o depósito de fotos

// Reexporta as funções que o resto do site usa, assim ninguém precisa
// repetir o endereço longo do Firebase em outros arquivos.
export { collection, query, where, getDocs, doc, setDoc, updateDoc, deleteDoc, increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
export { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
export { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

