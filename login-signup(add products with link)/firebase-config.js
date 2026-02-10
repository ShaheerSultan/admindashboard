// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBoifS-wLG58imxecqc0q9jmy42a9FHIXw",
    authDomain: "fir-project2-99798.firebaseapp.com",
    projectId: "fir-project2-99798",
    storageBucket: "fir-project2-99798.firebasestorage.app",
    messagingSenderId: "823933908359",
    appId: "1:823933908359:web:c0587cf54b68215e588f22",
    measurementId: "G-4RPNS9KQZ0"
  };

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();