const express = require('express') 
const router = express.Router() 
const { validation, confirmation } = require('../controllers/darajaController') 

router.post( '/c2b/validation', validation ) 
router.post( '/c2b/confirmation', confirmation ) 
router.get('/c2b/test', (req, res) => {
  console.log("✅ TEST ENDPOINT HIT");

  res.json({
    message: "Ngrok is working 🚀",
    time: new Date(),
  });
});


module.exports = router