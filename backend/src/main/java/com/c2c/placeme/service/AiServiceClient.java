package com.c2c.placeme.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
public class AiServiceClient {

    private final RestTemplate restTemplate;
    private final String aiServiceUrl;

    public AiServiceClient(@Value("${placeme.ai-service.url:http://localhost:8001}") String aiServiceUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(25000);
        this.restTemplate = new RestTemplate(factory);
        this.aiServiceUrl = aiServiceUrl.endsWith("/")
                ? aiServiceUrl.substring(0, aiServiceUrl.length() - 1)
                : aiServiceUrl;
    }

    public ResponseEntity<String> get(String path) {
        try {
            ResponseEntity<String> resp = restTemplate.getForEntity(aiServiceUrl + path, String.class);
            return ResponseEntity.status(resp.getStatusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(resp.getBody());
        } catch (HttpStatusCodeException ex) {
            return ResponseEntity.status(ex.getStatusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(ex.getResponseBodyAsString());
        } catch (RestClientException ex) {
            return serviceUnavailable(ex);
        }
    }

    public ResponseEntity<String> postAnalyze(
            MultipartFile file,
            String resumeText,
            Long jobId,
            String customJd,
            String targetRole) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        try {
            if (file != null && !file.isEmpty()) {
                body.add("file", toFileResource(file));
            }
        } catch (IOException ex) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Could not read uploaded resume file\"}");
        }
        if (resumeText != null && !resumeText.isBlank()) body.add("resume_text", resumeText);
        if (jobId != null) body.add("job_id", String.valueOf(jobId));
        if (customJd != null && !customJd.isBlank()) body.add("custom_jd", customJd);
        if (targetRole != null && !targetRole.isBlank()) body.add("target_role", targetRole);

        return postMultipart("/api/ai/analyze", body);
    }

    public ResponseEntity<String> postReadiness(String company, MultipartFile file, String resumeText) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("company", company);
        try {
            if (file != null && !file.isEmpty()) {
                body.add("file", toFileResource(file));
            }
        } catch (IOException ex) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Could not read uploaded resume file\"}");
        }
        if (resumeText != null && !resumeText.isBlank()) body.add("resume_text", resumeText);

        return postMultipart("/api/ai/readiness", body);
    }

    public ResponseEntity<String> postCompareBatch(Long jobId, List<MultipartFile> files) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("job_id", String.valueOf(jobId));
        try {
            if (files != null) {
                for (MultipartFile f : files) {
                    if (f != null && !f.isEmpty()) {
                        body.add("files", toFileResource(f));
                    }
                }
            }
        } catch (IOException ex) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Could not read one of the uploaded files\"}");
        }
        return postMultipart("/api/ai/compare-batch", body);
    }

    private ResponseEntity<String> postMultipart(String path, MultiValueMap<String, Object> body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        HttpEntity<MultiValueMap<String, Object>> req = new HttpEntity<>(body, headers);
        try {
            ResponseEntity<String> resp = restTemplate.postForEntity(aiServiceUrl + path, req, String.class);
            return ResponseEntity.status(resp.getStatusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(resp.getBody());
        } catch (HttpStatusCodeException ex) {
            return ResponseEntity.status(ex.getStatusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(ex.getResponseBodyAsString());
        } catch (RestClientException ex) {
            return serviceUnavailable(ex);
        }
    }

    private ByteArrayResource toFileResource(MultipartFile file) throws IOException {
        final String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";
        return new ByteArrayResource(file.getBytes()) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
    }

    private ResponseEntity<String> serviceUnavailable(RestClientException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"error\":\"AI Resume Analyzer service is offline. Start ai-service on port 8001.\"}");
    }
}
