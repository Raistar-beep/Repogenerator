"""
Patient Report Generator - Flask Backend
A simple backend that receives patient data and generates
a structured medical report as JSON response.
"""

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from datetime import datetime

# Initialize Flask app
app = Flask(__name__)

# Enable CORS so frontend can communicate with backend
CORS(app)


@app.route("/")
def index():
    """Serve the main HTML page."""
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate_report():
    """
    Receive patient data as JSON, build a structured
    medical report, and return it as JSON.
    """

    # Parse the incoming JSON data
    data = request.get_json()

    # Extract fields from the request
    patient_name = data.get("patientName", "").strip()
    age = data.get("age", "").strip()
    gender = data.get("gender", "").strip()
    symptoms = data.get("symptoms", "").strip()
    diagnosis = data.get("diagnosis", "").strip()
    medicines = data.get("medicines", "").strip()

    # ---------- Server-side validation ----------
    errors = []

    if not patient_name:
        errors.append("Patient Name is required.")
    if not age:
        errors.append("Age is required.")
    else:
        try:
            age_int = int(age)
            if age_int <= 0:
                errors.append("Age must be greater than 0.")
            if age_int > 150:
                errors.append("Please enter a valid age.")
        except ValueError:
            errors.append("Age must be a number.")

    if not gender:
        errors.append("Please select a Gender.")
    if not symptoms:
        errors.append("Symptoms field is required.")
    if not diagnosis:
        errors.append("Diagnosis field is required.")
    if not medicines:
        errors.append("Medicines field is required.")

    # If there are errors, return them
    if errors:
        return jsonify({"success": False, "errors": errors}), 400

    # ---------- Build the report ----------
    current_date = datetime.now().strftime("%B %d, %Y")
    current_time = datetime.now().strftime("%I:%M %p")

    report = {
        "success": True,
        "report": {
            "hospitalName": "MedCare General Hospital",
            "hospitalAddress": "Supaul, Ward No 4",
            "hospitalPhone": "+1 (800) 234-5678",
            "reportTitle": "PATIENT MEDICAL REPORT",
            "reportId": f"MCG-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "date": current_date,
            "time": current_time,
            "patient": {
                "name": patient_name,
                "age": age,
                "gender": gender,
            },
            "symptoms": symptoms,
            "diagnosis": diagnosis,
            "medicines": medicines,
            "doctorName": "Dr Tejaswi",
            "doctorSpecialization": "General Medicine",
            "doctorLicense": "LMC-20184-5621",
            "notes": "This report is generated for informational purposes. "
                     "Follow the prescribed medication schedule. "
                     "Follow-up consultation recommended after 7 days.",
            "footer": "This is a computer-generated report. No physical signature required.",
        },
    }

    return jsonify(report)


# Run the Flask development server
if __name__ == "__main__":
    app.run(debug=True, port=5000)