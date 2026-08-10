const API = "/api";


/* ---------------- API ---------------- */

async function api(url, options = {}) {

  const response = await fetch(
    API + url,
    {
      headers: {
        "Content-Type":
          "application/json"
      },
      ...options
    }
  );

  const data =
    await response.json();

  if (!response.ok) {

    throw new Error(
      data.error ||
      "Request failed"
    );

  }

  return data;
}


/* ---------------- MODE ---------------- */

function setMode(mode) {

  if (mode === "medicine") {

    document.body.classList.add(
      "medicine"
    );

    document
      .getElementById("medicineMode")
      .classList.add("active");

    document
      .getElementById("queueMode")
      .classList.remove("active");

    document
      .getElementById("medicine")
      .scrollIntoView({
        behavior: "smooth"
      });

  } else {

    document.body.classList.remove(
      "medicine"
    );

    document
      .getElementById("queueMode")
      .classList.add("active");

    document
      .getElementById("medicineMode")
      .classList.remove("active");

    document
      .getElementById("booking")
      .scrollIntoView({
        behavior: "smooth"
      });

  }

}


/* ---------------- LOAD HOSPITALS ---------------- */

async function loadHospitals() {

  const hospitals =
    await api("/hospitals");

  const select =
    document.getElementById(
      "hospitalSelect"
    );

  const grid =
    document.getElementById(
      "hospitalGrid"
    );

  hospitals.forEach(hospital => {

    const option =
      document.createElement(
        "option"
      );

    option.value =
      hospital.id;

    option.textContent =
      `${hospital.id}. ${hospital.name}`;

    select.appendChild(option);


    const card =
      document.createElement(
        "div"
      );

    card.className =
      "hospital-card";

    card.innerHTML = `

      <small>
      HOSPITAL ${hospital.id}
      </small>

      <h3>
      🏥 ${hospital.name}
      </h3>

      <p>
      👨‍⚕️ Dr. ${hospital.doctor.join(", Dr. ")}
      </p>

      <p>
      ☎ ${hospital.phone}
      </p>

      <a
      href="${hospital.map}"
      target="_blank">

      📍 Location

      </a>

    `;

    grid.appendChild(card);

  });

}


/* ---------------- HOSPITAL SELECT ---------------- */

document
  .getElementById(
    "hospitalSelect"
  )
  .addEventListener(
    "change",
    async function () {

      const hospitalId =
        this.value;

      const doctorSelect =
        document.getElementById(
          "doctorSelect"
        );

      const info =
        document.getElementById(
          "hospitalInfo"
        );

      const mapButton =
        document.getElementById(
          "mapButton"
        );

      if (!hospitalId) {

        doctorSelect.disabled =
          true;

        return;

      }

      const hospitals =
        await api("/hospitals");

      const hospital =
        hospitals.find(
          h =>
            h.id ===
            Number(hospitalId)
        );

      info.innerHTML = `

        <p>
        🏥 ${hospital.name}
        </p>

        <p>
        ☎ ${hospital.phone}
        </p>

      `;

      mapButton.href =
        hospital.map;


      const doctors =
        await api(
          `/doctors/${hospitalId}`
        );

      doctorSelect.innerHTML =
        `<option value="">
        Select Doctor
        </option>`;

      doctors.forEach(
        doctor => {

          const option =
            document.createElement(
              "option"
            );

          option.value =
            doctor;

          option.textContent =
            `Dr. ${doctor}`;

          doctorSelect.appendChild(
            option
          );

        }
      );

      doctorSelect.disabled =
        false;

    }
  );


/* ---------------- TOKEN ---------------- */

document
  .getElementById(
    "tokenForm"
  )
  .addEventListener(
    "submit",
    async function(event) {

      event.preventDefault();

      const form =
        new FormData(this);

      const data =
        Object.fromEntries(
          form.entries()
        );

      try {

        const result =
          await api(
            "/tokens",
            {
              method: "POST",
              body:
                JSON.stringify(data)
            }
          );

        document
          .getElementById(
            "resultToken"
          )
          .textContent =
          "#" +
          result.token.token;

        document
          .getElementById(
            "heroToken"
          )
          .textContent =
          "#" +
          result.token.token;

        document
          .getElementById(
            "resultPatient"
          )
          .textContent =
          result.token.patientName;

        document
          .getElementById(
            "resultDetails"
          )
          .textContent =

          `${result.token.hospitalName}
           • Dr. ${result.token.doctor}
           • ${result.token.phone}`;


        alert(
          `Token generated successfully: #${result.token.token}`
        );

        this.reset();

      }

      catch(error) {

        alert(
          error.message
        );

      }

    }
  );


/* ---------------- MEDICINE ---------------- */

document
  .getElementById(
    "medicineForm"
  )
  .addEventListener(
    "submit",
    async function(event) {

      event.preventDefault();

      const form =
        new FormData(this);

      const data =
        Object.fromEntries(
          form.entries()
        );

      try {

        const result =
          await api(
            "/medicines",
            {
              method: "POST",
              body:
                JSON.stringify(data)
            }
          );

        const list =
          document.getElementById(
            "reminderList"
          );

        const item =
          document.createElement(
            "div"
          );

        item.className =
          "bot-message";

        item.innerHTML = `

          💊 <b>
          ${result.medicine.medicine}
          </b>

          <br>

          ${result.medicine.dose}

          <br>

          ⏰
          ${result.medicine.time}

        `;

        list.appendChild(item);

        this.reset();

        alert(
          "Medicine reminder saved!"
        );

      }

      catch(error) {

        alert(
          error.message
        );

      }

    }
  );


/* ---------------- AI ---------------- */

function toggleAI() {

  document
    .getElementById(
      "aiChat"
    )
    .classList.toggle(
      "open"
    );

}


async function askAI(question) {

  const messages =
    document.getElementById(
      "aiMessages"
    );

  const user =
    document.createElement(
      "div"
    );

  user.className =
    "user-message";

  user.textContent =
    question;

  messages.appendChild(
    user
  );


  const loading =
    document.createElement(
      "div"
    );

  loading.className =
    "bot-message";

  loading.textContent =
    "🤖 Thinking...";

  messages.appendChild(
    loading
  );


  messages.scrollTop =
    messages.scrollHeight;


  try {

    const result =
      await api(
        "/ai-help",
        {
          method: "POST",

          body:
            JSON.stringify({
              question
            })
        }
      );


    loading.remove();


    const answer =
      document.createElement(
        "div"
      );

    answer.className =
      "bot-message";

    answer.textContent =
      result.answer;

    messages.appendChild(
      answer
    );

  }

  catch(error) {

    loading.textContent =
      "⚠️ " +
      error.message;

  }

}


/* ---------------- PARALLAX ---------------- */

document.addEventListener(
  "mousemove",
  event => {

    const x =
      event.clientX /
      window.innerWidth -
      .5;

    const y =
      event.clientY /
      window.innerHeight -
      .5;

    document
      .querySelectorAll(
        ".hero-image"
      )
      .forEach(
        element => {

          element.style.transform =
            `translate(
              ${x * 15}px,
              ${y * 15}px
            )`;

        }
      );

  }
);


/* ---------------- START ---------------- */

loadHospitals();
