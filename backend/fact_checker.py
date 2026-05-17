import os
from dotenv import load_dotenv
import json

try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

load_dotenv(override=True)

def fact_check_transcript(transcript, engine="groq"):
    groq_key = os.getenv("GROQ_API_KEY")
    
    if engine == "groq" and (not groq_key or groq_key == "your_api_key_here"):
        return {"error": "Groq API key not configured. Please add it to backend/.env"}
        
    try:
        prompt = f"""
        You are a fact-checking assistant. Your job is to analyze the following video transcript 
        and provide a summary, and extract specific claims as exact quotes.
        
        You must respond ONLY with a valid JSON object in the exact following format:
        {{
            "summary": "Brief summary of the video claims.",
            "claims": [
                {{
                    "quote": "exact substring from the transcript",
                    "status": "TRUE",
                    "explanation": "A 1-2 sentence explanation of why this claim is true.",
                    "source_url": "https://example.com/source-link"
                }},
                {{
                    "quote": "another exact substring from the transcript",
                    "status": "FALSE",
                    "explanation": "Explanation of why this is false.",
                    "source_url": "https://example.com/source-link"
                }}
            ]
        }}
        
        Rules for claims:
        1. 'quote' MUST be an exact, word-for-word substring from the transcript. Do not paraphrase.
        2. 'status' MUST be one of: "TRUE", "FALSE", or "UNVERIFIED".
        3. 'explanation' MUST provide context on why the claim is rated as such.
        4. 'source_url' should be a real URL backing up the explanation. If no source is found, use an empty string "".
        
        Transcript:
        {transcript[:15000]}
        """
        
        if engine == "groq":
            if not OpenAI:
                raise Exception("OpenAI package is not installed. Run 'pip install openai'.")
            
            try:
                client = OpenAI(
                    base_url="https://api.groq.com/openai/v1",
                    api_key=os.getenv("GROQ_API_KEY")
                )
                
                response = client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[{"role": "user", "content": prompt}],
                    response_format={ "type": "json_object" }
                )
                json_text = response.choices[0].message.content.strip()
            except Exception as e:
                error_msg = str(e).lower()
                if "429" in error_msg:
                    raise Exception("Groq API rate limit reached. Please try again in a minute.")
                else:
                    raise Exception(f"Groq API error: {str(e)}")
            
        elif engine == "local":
            if not OpenAI:
                raise Exception("OpenAI package is not installed. Run 'pip install openai'.")
                
            try:
                # Connect to local Ollama instance
                client = OpenAI(base_url="http://127.0.0.1:11434/v1", api_key="ollama")
                
                response = client.chat.completions.create(
                    model="llama3",
                    messages=[{"role": "user", "content": prompt}],
                    response_format={ "type": "json_object" }
                )
                json_text = response.choices[0].message.content.strip()
            except Exception as e:
                error_msg = str(e).lower()
                if "connection" in error_msg or "connect" in error_msg:
                    raise Exception("Ollama connection failed. Please: 1. Start Ollama. 2. Run 'ollama run llama3' in your terminal.")
                elif "404" in error_msg or "not found" in error_msg:
                    raise Exception("Model 'llama3' not found in Ollama. Please run 'ollama pull llama3' in your terminal.")
                else:
                    raise e
            
        else:
            raise Exception(f"Unknown engine: {engine}")
            
        # Clean up any markdown formatting from the response
        if json_text.startswith("```json"):
            json_text = json_text[7:]
        elif json_text.startswith("```"):
            json_text = json_text[3:]
        if json_text.endswith("```"):
            json_text = json_text[:-3]
            
        json_text = json_text.strip()
        parsed_json = json.loads(json_text)
        
        # --- Strict Point Scoring Formula ---
        calculated_score = 100
        
        if "claims" in parsed_json and isinstance(parsed_json["claims"], list):
            for claim in parsed_json["claims"]:
                status = claim.get("status", "").upper()
                if status == "FALSE":
                    calculated_score -= 15
                elif status == "UNVERIFIED":
                    calculated_score -= 5
                    
        parsed_json["score"] = max(0, calculated_score)
        
        return {"result": parsed_json}
    except Exception as e:
        error_msg = str(e)
        return {"error": f"Failed to run fact check: {error_msg}"}
