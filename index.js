const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const twilio = require("twilio");
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json());

const ADMIN_WHATSAPP = "whatsapp:+919486869758";

const hospitals = [
  {
    id: 1,
    name: "Surendra Hospital",
    doctor: ["Selvi"],
    phone: "Verify with hospital",
    map: "https://www.google.com/maps/search/?api=1&query=Surendra+Hospital+Cuddalore"
  },
  {
    id: 2,
    name: "Government General Hospital Cuddalore",
    doctor: ["Gopi"],
    phone: "04142 230052",
    map: "https://www.google.com/maps/search/?api=1&query=Government+General+Hospital+Cuddalore"
  },
  {
    id: 3,
    name: "Vasantham Hospital",
    doctor: ["Karunugaran"],
    phone: "Verify with hospital",
    map: "https://www.google.com/maps/search/?api=1&query=Vasantham+Hospital+Cuddalore"
  },
  {
    id: 4,
    name: "Maruthi Hospital",
    doctor: ["Karan"],
    phone: "04142 284666",
    map: "https://www.google.com/maps/search/?api=1&query=Maruthi+Hospital+Cuddalore"
  },
  {
    id: 5,
    name: "Thulasi Hospital",
    doctor: ["Monoj"],
    phone: "Verify with hospital",
    map: "https://www.google.com/maps/search/?api=1&query=Thulasi+Hospital+Cuddalore"
  },
  {
    id: 6,
    name: "Saravana Hospital",
    doctor: ["Sam", "Sai"],
    phone: "04142 231662",
    map: "https://www.google.com/maps/search/?api=1&query=Saravana+Hospital+Cuddalore"
  },
  {
    id: 7,
    name: "Be Well Hospitals",
    doctor: ["Jayakumar"],
    phone: "Verify with hospital",
    map: "https://www.google.com/maps/search/?api=1&query=Be+Well+Hospitals+Cuddalore"
  },
  {
    id: 8,
    name: "Nandhan Hospital",
    doctor: ["Ravi"],
    phone: "Verify with hospital",
    map: "https://www.google.com/maps/search/?api=1&query=Nandhan+Hospital+Cuddalore"
  }
];

let tokenNumber = 0;
let tokens = [];
let medicines = [];

let Token;
let Medicine;

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const tokenSchema = new mongoose.Schema({
      token: Number,
      patientName: String,
      phone: String,
      age: Number,
      hospitalId: Number,
      hospitalName: String,
      doctor: String,
      status: String,
      createdAt: {
        type: Date,
        default: Date.now
      }
    });

    const medicineSchema = new mongoose.Schema({
      patientName: String,
      phone: String,
      medicine: String,
      dose: String,
      time: String,
      createdAt: {
        type: Date,
        default: Date.now
      }
    });

    Token = mongoose.models.Token || mongoose.model("Token", tokenSchema);
    Medicine =
      mongoose.models.Medicine ||
      mongoose.model("Medicine", medicineSchema);

    return true;
  } catch (error) {
    console.log("MongoDB error:", error.message);
    return false;
  }
}

/* ---------------- HEALTH CHECK ---------------- */

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SmartCare backend is running"
  });
});

/* ---------------- HOSPITALS ---------------- */

app.get("/api/hospitals", (req, res) => {
  res.json(hospitals);
});

/* ---------------- DOCTORS ---------------- */

app.get("/api/doctors/:hospitalId", (req, res) => {
  const hospital = hospitals.find(
    h => h.id === Number(req.params.hospitalId)
  );

  if (!hospital) {
    return res.status(404).json({
      error: "Hospital not found"
    });
  }

  res.json(hospital.doctor);
});

/* ---------------- WHATSAPP ---------------- */

async function sendWhatsApp(message) {

  if (
    !process.env.TWILIO_ACCOUNT_SID ||
    !process.env.TWILIO_AUTH_TOKEN ||
    !process.env.TWILIO_WHATSAPP_FROM
  ) {
    return {
      sent: false,
      message: "Twilio is not configured"
    };
  }

  try {

    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    const result = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: ADMIN_WHATSAPP,
      body: message
    });

    return {
      sent: true,
      sid: result.sid
    };

  } catch (error) {

    return {
      sent: false,
      message: error.message
    };

  }
}

/* ---------------- TOKEN GENERATION ---------------- */

app.post("/api/tokens", async (req, res) => {

  try {

    const {
      patientName,
      phone,
      age,
      hospitalId,
      doctor
    } = req.body;

    if (!patientName || !phone || !hospitalId || !doctor) {

      return res.status(400).json({
        error: "Please fill all required fields"
      });

    }

    const cleanPhone = String(phone).replace(/\D/g, "");

    if (!/^[6-9][0-9]{9}$/.test(cleanPhone)) {

      return res.status(400).json({
        error: "Enter a valid 10-digit Indian mobile number"
      });

    }

    const hospital = hospitals.find(
      h => h.id === Number(hospitalId)
    );

    if (!hospital) {

      return res.status(400).json({
        error: "Invalid hospital"
      });

    }

    if (!hospital.doctor.includes(doctor)) {

      return res.status(400).json({
        error: "Doctor is not available in selected hospital"
      });

    }

    let database = await connectDB();

    let newToken;

    if (database) {

      const latest = await Token
        .findOne()
        .sort({ token: -1 })
        .lean();

      newToken = (latest?.token || 0) + 1;

    } else {

      tokenNumber++;
      newToken = tokenNumber;

    }

    const record = {

      token: newToken,

      patientName,

      phone: cleanPhone,

      age: age || "",

      hospitalId: hospital.id,

      hospitalName: hospital.name,

      doctor,

      status: "Waiting"

    };

    if (database) {

      await Token.create(record);

    } else {

      tokens.push(record);

    }

    const whatsappMessage = `
🏥 SMARTCARE CUDDALORE

🎫 NEW PATIENT TOKEN

Token: #${newToken}

Patient: ${patientName}

Mobile: ${cleanPhone}

Hospital: ${hospital.name}

Doctor: Dr. ${doctor}

Status: Waiting
`;

    const whatsapp = await sendWhatsApp(
      whatsappMessage
    );

    res.json({

      success: true,

      token: record,

      whatsapp

    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Token generation failed"
    });

  }

});

/* ---------------- GET TOKENS ---------------- */

app.get("/api/tokens", async (req, res) => {

  const phone = String(
    req.query.phone || ""
  ).replace(/\D/g, "");

  if (!phone) {

    return res.status(400).json({
      error: "Phone number required"
    });

  }

  const database = await connectDB();

  if (database) {

    const result = await Token
      .find({ phone })
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json(result);

  }

  res.json(
    tokens.filter(t => t.phone === phone)
  );

});

/* ---------------- MEDICINE ---------------- */

app.post("/api/medicines", async (req, res) => {

  const {
    patientName,
    phone,
    medicine,
    dose,
    time
  } = req.body;

  if (
    !patientName ||
    !phone ||
    !medicine ||
    !time
  ) {

    return res.status(400).json({
      error: "Please fill all medicine fields"
    });

  }

  const medicineData = {

    patientName,

    phone: String(phone).replace(/\D/g, ""),

    medicine,

    dose: dose || "As prescribed",

    time

  };

  const database = await connectDB();

  if (database) {

    await Medicine.create(
      medicineData
    );

  } else {

    medicines.push(
      medicineData
    );

  }

  res.json({

    success: true,

    medicine: medicineData

  });

});

/* ---------------- GET MEDICINES ---------------- */

app.get("/api/medicines", async (req, res) => {

  const phone = String(
    req.query.phone || ""
  ).replace(/\D/g, "");

  const database = await connectDB();

  if (database) {

    const result = await Medicine
      .find({ phone })
      .sort({ time: 1 });

    return res.json(result);

  }

  res.json(
    medicines.filter(
      m => m.phone === phone
    )
  );

});

/* ---------------- AI HELPER ---------------- */

app.post("/api/ai-help", async (req, res) => {

  const question = String(
    req.body.question || ""
  ).trim();

  if (!question) {

    return res.status(400).json({
      error: "Please enter your question"
    });

  }

  if (!process.env.OPENAI_API_KEY) {

    return res.status(503).json({
      error:
        "AI is not configured. Add OPENAI_API_KEY in Vercel."
    });

  }

  try {

    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const response =
      await client.responses.create({

        model:
          process.env.OPENAI_MODEL || "gpt-5",

        instructions: `
You are SmartCare AI Helper.

Help users with:

- Patient token booking
- Hospital selection
- Doctor selection
- Medicine reminder usage
- WhatsApp help
- General health information

You are NOT a doctor.

Never diagnose a patient.

Never prescribe or change medicine doses.

Never claim real-time doctor availability.

For emergency symptoms, advise the user to seek immediate medical care.

Keep answers short, clear and friendly.

SmartCare hospitals:

1. Surendra Hospital - Dr. Selvi
2. Government General Hospital Cuddalore - Dr. Gopi
3. Vasantham Hospital - Dr. Karunugaran
4. Maruthi Hospital - Dr. Karan
5. Thulasi Hospital - Dr. Monoj
6. Saravana Hospital - Dr. Sam / Dr. Sai
7. Be Well Hospitals - Dr. Jayakumar
8. Nandhan Hospital - Dr. Ravi

WhatsApp help:
+91 94868 69758
`,

        input: question,

        max_output_tokens: 500

      });

    res.json({

      success: true,

      answer:
        response.output_text

    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "AI helper temporarily unavailable"
    });

  }

});

module.exports = app;
