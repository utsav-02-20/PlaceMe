package com.c2c.placeme.controller;

import com.c2c.placeme.service.AiServiceClient;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiProxyController {

    private final AiServiceClient ai;

    public AiProxyController(AiServiceClient ai) {
        this.ai = ai;
    }

    @GetMapping("/jobs")
    public ResponseEntity<String> jobs() {
        return ai.get("/api/ai/jobs");
    }

    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<String> job(@PathVariable Long jobId) {
        return ai.get("/api/ai/jobs/" + jobId);
    }

    @GetMapping("/companies")
    public ResponseEntity<String> companies() {
        return ai.get("/api/ai/companies");
    }

    @PostMapping("/analyze")
    public ResponseEntity<String> analyze(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "resume_text", required = false) String resumeText,
            @RequestParam(value = "job_id", required = false) Long jobId,
            @RequestParam(value = "custom_jd", required = false) String customJd,
            @RequestParam(value = "target_role", required = false) String targetRole) {
        return ai.postAnalyze(file, resumeText, jobId, customJd, targetRole);
    }

    @PostMapping("/readiness")
    public ResponseEntity<String> readiness(
            @RequestParam("company") String company,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "resume_text", required = false) String resumeText) {
        return ai.postReadiness(company, file, resumeText);
    }

    @PostMapping("/compare-batch")
    @PreAuthorize("hasAnyRole('RECRUITER','ADMIN')")
    public ResponseEntity<String> compareBatch(
            @RequestParam("job_id") Long jobId,
            @RequestParam("files") List<MultipartFile> files) {
        return ai.postCompareBatch(jobId, files);
    }
}
