import os
import json
import numpy as np
import logging
from sqlalchemy.orm import Session
from pypdf import PdfReader

from app.core.config import settings
from app.models.all_models import DocumentIndex
from app.services.ai_service import ai_service

logger = logging.getLogger("curebuddy.rag")

# Import FAISS, handling import errors gracefully if compiling is issues
try:
    import faiss
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False
    logger.warning("FAISS is not available. RAG will run in Keyword-Similarity mode.")

class RAGService:
    def __init__(self):
        self.dimension = 768  # Standard size for Gemini text-embedding-004
        self.has_gemini = ai_service.has_gemini

    def _get_embedding(self, text: str) -> list[float]:
        """Generate vector embedding for the text segment."""
        if self.has_gemini:
            try:
                import google.generativeai as genai
                result = genai.embed_content(
                    model="models/text-embedding-004",
                    contents=text,
                    task_type="retrieval_document"
                )
                return result['embedding']
            except Exception as e:
                logger.error(f"Error calling Gemini embeddings: {e}")
        
        # Deterministic mock dense vector representation based on text hashes
        np.random.seed(hash(text) % (2**32 - 1))
        vec = np.random.randn(self.dimension)
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return list(vec)

    def _extract_text(self, file_path: str) -> str:
        """Extract text content from text files or PDFs."""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        _, ext = os.path.splitext(file_path.lower())
        
        if ext == ".pdf":
            try:
                reader = PdfReader(file_path)
                text = ""
                for page in reader.pages:
                    content = page.extract_text()
                    if content:
                        text += content + "\n"
                return text
            except Exception as e:
                logger.error(f"Error reading PDF: {e}")
                raise ValueError(f"Unable to parse PDF file: {e}")
        else:
            # Assume plain text or md
            try:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    return f.read()
            except Exception as e:
                logger.error(f"Error reading text file: {e}")
                raise ValueError(f"Unable to parse text file: {e}")

    def _chunk_text(self, text: str, chunk_size: int = 600, overlap: int = 100) -> list[str]:
        """Split document text into overlapping segments."""
        words = text.split()
        chunks = []
        
        # Word-based chunking
        i = 0
        while i < len(words):
            chunk_words = words[i:i + chunk_size]
            chunks.append(" ".join(chunk_words))
            i += (chunk_size - overlap)
            if i + (chunk_size - overlap) >= len(words) and i < len(words):
                # Add final chunk
                chunks.append(" ".join(words[i:]))
                break
        
        return [c for c in chunks if len(c.strip()) > 10]

    def add_document(self, db: Session, tenant_id: int, file_name: str, file_path: str, document_type: str) -> DocumentIndex:
        """Process an uploaded document, chunk, embed, and store in FAISS index."""
        # Extract and chunk
        text = self._extract_text(file_path)
        chunks = self._chunk_text(text)
        
        if not chunks:
            raise ValueError("Document contains no readable text content.")
            
        # Get embeddings
        embeddings = [self._get_embedding(chunk) for chunk in chunks]
        
        # Paths for FAISS index and chunk metadata JSON
        index_file = os.path.join(settings.INDEX_DIR, f"tenant_{tenant_id}.index")
        metadata_file = os.path.join(settings.INDEX_DIR, f"tenant_{tenant_id}.json")
        
        # Load existing index & metadata if available, otherwise create new
        existing_metadata = []
        if os.path.exists(metadata_file):
            try:
                with open(metadata_file, "r", encoding="utf-8") as f:
                    existing_metadata = json.load(f)
            except Exception:
                existing_metadata = []

        new_metadata = []
        for i, chunk in enumerate(chunks):
            new_metadata.append({
                "file_name": file_name,
                "document_type": document_type,
                "text": chunk,
                "global_index": len(existing_metadata) + i
            })
            
        combined_metadata = existing_metadata + new_metadata
        
        if FAISS_AVAILABLE:
            if os.path.exists(index_file):
                try:
                    index = faiss.read_index(index_file)
                except Exception:
                    index = faiss.IndexFlatL2(self.dimension)
            else:
                index = faiss.IndexFlatL2(self.dimension)
                
            # Add to index
            index.add(np.array(embeddings).astype('float32'))
            faiss.write_index(index, index_file)
        else:
            # Offline mock placeholder for FAISS index write
            pass

        # Save metadata JSON
        with open(metadata_file, "w", encoding="utf-8") as f:
            json.dump(combined_metadata, f, indent=2)

        # Generate summary
        snippet = text[:1000]
        summary_prompt = f"Summarize this document snippet in 2 sentences:\n{snippet}"
        try:
            if ai_service.has_gemini:
                import google.generativeai as genai
                model = genai.GenerativeModel("gemini-1.5-flash")
                summary = model.generate_content(summary_prompt).text.strip()
            else:
                summary = f"Summary of {file_name}. Contains guidelines for {document_type} clinical protocols."
        except Exception:
            summary = f"Summary of {file_name}. Contains guidelines for {document_type} clinical protocols."

        # Save record to Database
        doc_record = DocumentIndex(
            tenant_id=tenant_id,
            file_name=file_name,
            file_path=file_path,
            faiss_index_path=index_file if FAISS_AVAILABLE else "metadata_fallback",
            document_type=document_type,
            summary=summary
        )
        db.add(doc_record)
        db.commit()
        db.refresh(doc_record)
        
        return doc_record

    def search_rag(self, tenant_id: int, query: str, k: int = 3) -> list[dict]:
        """Search tenant FAISS index and return best matching chunks for query."""
        metadata_file = os.path.join(settings.INDEX_DIR, f"tenant_{tenant_id}.json")
        index_file = os.path.join(settings.INDEX_DIR, f"tenant_{tenant_id}.index")
        
        if not os.path.exists(metadata_file):
            return []
            
        with open(metadata_file, "r", encoding="utf-8") as f:
            metadata = json.load(f)
            
        if FAISS_AVAILABLE and os.path.exists(index_file) and len(metadata) > 0:
            try:
                index = faiss.read_index(index_file)
                query_vec = np.array([self._get_embedding(query)]).astype('float32')
                distances, indices = index.search(query_vec, k)
                
                results = []
                for dist, idx in zip(distances[0], indices[0]):
                    if idx < len(metadata) and idx >= 0:
                        chunk_info = metadata[idx]
                        results.append({
                            "file_name": chunk_info["file_name"],
                            "document_type": chunk_info["document_type"],
                            "text": chunk_info["text"],
                            "score": float(dist)
                        })
                return results
            except Exception as e:
                logger.error(f"FAISS search failed: {e}. Falling back to keyword search.")

        # Keyword matching fallback (useful when FAISS is unavailable or failed)
        query_words = set(query.lower().split())
        scored_chunks = []
        for chunk in metadata:
            chunk_text_lower = chunk["text"].lower()
            score = sum(1 for w in query_words if w in chunk_text_lower)
            if score > 0:
                scored_chunks.append((score, chunk))
                
        scored_chunks.sort(key=lambda x: x[0], reverse=True)
        return [
            {
                "file_name": item[1]["file_name"],
                "document_type": item[1]["document_type"],
                "text": item[1]["text"],
                "score": float(item[0])
            }
            for item in scored_chunks[:k]
        ]

    def rag_answer(self, tenant_id: int, query: str) -> dict:
        """Perform search, construct cited prompt context, and return response with references."""
        chunks = self.search_rag(tenant_id, query, k=3)
        
        if not chunks:
            return {
                "answer": "I couldn't find any documents related to your query in the organizational knowledge base. Please upload guidelines, SOPs, or textbooks first.",
                "citations": []
            }
            
        context_parts = []
        citations = []
        for i, chunk in enumerate(chunks):
            ref_id = f"[{i+1}]"
            context_parts.append(f"Source: {chunk['file_name']} {ref_id}\nContent: {chunk['text']}\n")
            citations.append({
                "id": i+1,
                "file_name": chunk["file_name"],
                "document_type": chunk["document_type"],
                "snippet": chunk["text"][:150] + "..."
            })
            
        context_str = "\n---\n".join(context_parts)
        
        system_instruction = (
            "You are a medical research assistant. Answer the user's question using only the provided context. "
            "Attribute your claims using numbers matching the sources e.g. [1], [2]. "
            "If the answer is not in the context, clearly state that the provided guidelines do not cover the topic."
        )
        
        prompt = f"Context:\n{context_str}\n\nQuestion: {query}"
        
        try:
            if ai_service.has_gemini:
                import google.generativeai as genai
                model = genai.GenerativeModel("gemini-1.5-flash")
                # Using normal text generation for flexible Markdown cited output
                answer = model.generate_content(
                    prompt, 
                    generation_config={"temperature": 0.2},
                    contents=[system_instruction + "\n\n" + prompt]
                ).text.strip()
            else:
                # Mock RAG generator fallback
                ref_list = ", ".join([f"[{c['id']}]" for c in citations])
                answer = (
                    f"Based on the provided guidelines: '{citations[0]['file_name']}' {ref_list}, "
                    f"we can conclude that the query '{query}' is addressed under standard operating procedures. "
                    "For optimal safety, confirm treatment thresholds according to local hospital code definitions."
                )
        except Exception as e:
            logger.error(f"Error generating RAG answer: {e}")
            answer = "Error generating response. However, files matched: " + ", ".join([c["file_name"] for c in citations])

        return {
            "answer": answer,
            "citations": citations
        }

rag_service = RAGService()
