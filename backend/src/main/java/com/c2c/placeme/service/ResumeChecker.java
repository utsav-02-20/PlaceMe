package com.c2c.placeme.service;

import com.c2c.placeme.model.Job;
import com.c2c.placeme.model.User;
import org.springframework.stereotype.Component;

@Component
public class ResumeChecker {

    public double calculateScore(User student, Job job) {
        if (student == null || job == null) {
            return 0.0;
        }
        String skills = job.getSkills();
        if (skills == null || skills.isBlank()) {
            return 0.5;
        }
        int skillCount = (int) java.util.Arrays.stream(skills.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .count();
        return Math.min(1.0, 0.4 + Math.min(0.6, skillCount * 0.15));
    }
}
