
from src.agents.graph import skillmap_graph


initial_state = {
    "user_query": "I want to become a Data Scientist",
    "target_role": "",
    "student_skills": ["Python"],

    "jobs": [],
    "extracted_skills": {},
    "job_categories": [],

    "market_analysis": {},
    "skill_gap": {},

    "recommendations": [],
    "final_response": ""
}


result = skillmap_graph.invoke(initial_state)

print("\n===== SKILLMAP TN RESULTS =====")

print("\nTarget role:")
print(result["target_role"])

print("\nExtracted skills:")
print(result["extracted_skills"])

print("\nJob categories:")
print(result["job_categories"])

print("\nMarket analysis:")
print(result["market_analysis"])

print("\nStudent skill gap:")
print(result["skill_gap"])

print("\nWorkflow completed successfully!")
print("\nCareer recommendations:")
for recommendation in result["recommendations"]:
    print("-", recommendation)

print("\nFinal career advisor response:")
print(result["final_response"])