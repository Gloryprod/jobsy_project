<?php

use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminWalletController;
use App\Http\Controllers\Admin\ApplicantController;
use App\Http\Controllers\Admin\CompanyController;
use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\CourseValidationController;
use App\Http\Controllers\Admin\ModuleController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Candidat\CandidatController;
use App\Http\Controllers\Candidat\ExamSubmissionController;
use App\Http\Controllers\Candidat\DiplomeController;
use App\Http\Controllers\Candidat\FormationController;
use App\Http\Controllers\Candidat\AchatJetonController;
use App\Http\Controllers\Candidat\JetonController;
use App\Http\Controllers\Candidat\RevisionController;
use App\Http\Controllers\Auth\RefreshTokenController;
use App\Http\Controllers\Candidat\CandidatureController;
use App\Http\Controllers\Candidat\CourseCatalogueController;
use App\Http\Controllers\Candidat\CourseWorkspaceController;
use App\Http\Controllers\Candidat\ProfileController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\Entreprise\EntrepriseController;
use App\Http\Controllers\GeneralController;
use App\Http\Controllers\Candidat\MissionsController as CandidatMissionController;
use App\Http\Controllers\Candidat\WalletController;
use App\Http\Controllers\Candidat\BadgeController;
use App\Http\Controllers\Entreprise\MissionController as EntrepriseMissionController;
use App\Http\Controllers\Entreprise\PaymentController;
use App\Http\Controllers\MissionTrackingController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PublicCourseController;
use App\Http\Controllers\PublicMissionController;
use App\Http\Controllers\WebhookController;
use App\Http\Controllers\Entreprise\DashboardController;
use App\Http\Controllers\Admin\FinalExamQuestionController;
use App\Http\Controllers\Admin\ExamProjectController;
use App\Http\Controllers\Candidat\CandidatProposalController;
use App\Http\Controllers\Candidat\MatchingMissionController;
use App\Http\Controllers\CertificateVerificationController;
use App\Http\Controllers\Entreprise\MatchingController;
use App\Http\Controllers\Entreprise\MissionProposalController;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use App\Models\User;

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:inscription');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/refresh', [RefreshTokenController::class, 'refresh'])->middleware('throttle:10,1,refresh');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:oubli');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:reinitialisation');
Route::post('logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'access.token']);
Route::post('/webhooks/kkiapay', [WebhookController::class, 'handleKkiaPay']);
Route::post('/webhooks/kkiapay/payouts', [WebhookController::class, 'handleKkiaPayPayouts'])->middleware('throttle:60,1,webhook');
Route::post('/webhooks/kkiapay/deposits', [WebhookController::class, 'depositWebhook']);
Route::get('/public_missions', [PublicMissionController::class, 'index']);
Route::get('/public_courses', [PublicCourseController::class, 'index']);
Route::get('/certificates/verify/{hash}', [CertificateVerificationController::class, 'verify']);
Route::get('/courses/{courseId}/{hash}/certificate/download', [CertificateVerificationController::class, 'downloadCertificate']);

Route::post('/email/verification-notification', function (Request $request) {
    $request->user()->sendEmailVerificationNotification();
    return response()->json(['message' => 'Email de vérification envoyé']);
})->middleware(['auth:sanctum', 'throttle:3,1'])->name('verification.send');

Route::get('/auth/verify-email/{id}/{hash}', function ($id, $hash, Request $request) {
    $user = User::find($id);

    if (!$user) {
        return response()->json(['message' => 'Utilisateur introuvable'], 404);
    }

    if (!hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
        return response()->json(['message' => 'Le lien de vérification est invalide.'], 403);
    }

    // Mark email as verified
    if (!$user->hasVerifiedEmail()) {
        $user->markEmailAsVerified();
    }

    // config() et non env() : env() renvoie null une fois la configuration mise en cache
    return redirect(frontendUrl('/email-verified'));
})->middleware('signed')->name('verification.verify');


Route::post('/auth/resend-verification', function (Request $request) {
    $request->validate(['email' => 'required|email']);

    $user = User::where('email', $request->email)->first();

    if ($user && !$user->hasVerifiedEmail()) {
        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $e) {
            report($e);

            // Le service d'envoi est en panne : mieux vaut le dire que promettre un e-mail qui n'arrivera pas
            return response()->json(['message' => "Le service d'e-mail ne répond pas pour le moment. Réessayez dans quelques minutes."], 503);
        }
    }

    // Même réponse dans tous les cas : ce formulaire ne doit pas révéler quels emails sont inscrits
    return response()->json(['message' => 'Si un compte non vérifié correspond à cette adresse, un nouveau lien vient d\'être envoyé.']);
})->middleware('throttle:verification');

Route::middleware(['auth:sanctum', 'access.token'])->get('/user', [AuthController::class, 'userProfile']);

Route::middleware(['auth:sanctum' , 'access.token'])->group(function() {
    Route::get('/getFilterData', [GeneralController::class, 'getFilterData']);
    Route::post('/mission-offers/{id}/update-status', [MissionTrackingController::class, 'updateStatus']);
    // Contrat PDF (disque privé) : candidat de l'offre ou entreprise de la mission uniquement
    Route::get('/mission-offers/{id}/contract', [ContractController::class, 'download']);

    // Notifications de l'utilisateur connecté, quel que soit son rôle (candidat, entreprise, admin)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread', [NotificationController::class, 'unread']);
    Route::patch('/notifications/mark-as-read', [NotificationController::class, 'markAsRead']);
});

Route::middleware(['auth:sanctum', 'role:JEUNE', 'access.token'])->group(function() {
    Route::get('/candidat/profile', [CandidatController::class, 'candidatProfile']);
    Route::get('/candidat/diplomes', [DiplomeController::class, 'index']);
    Route::get('/candidat/formations', [FormationController::class, 'index']);

    Route::post('/update/info', [CandidatController::class, 'updateInfo']);
    Route::post('/update/contact', [CandidatController::class, 'updateContact']);
    Route::post('/candidat/diplome', [CandidatController::class, 'createDiplome'])->middleware('throttle:uploads');
    Route::post('/candidat/formation', [CandidatController::class, 'createFormation'])->middleware('throttle:uploads');
    Route::post('/candidat/cv', [CandidatController::class, 'saveCv'])->middleware(['throttle:ai', 'throttle:uploads']);
    Route::post('/candidat/concours', [CandidatController::class, 'saveConcours']);
    Route::post('/candidat/communaute', [CandidatController::class, 'saveCommunaute']);

    Route::patch('/candidat/diplomes/{id}', [DiplomeController::class, 'update']);
    Route::patch('/formations/{formation}', [FormationController::class, 'update']);

    Route::delete('/candidat/cv', [CandidatController::class, 'deleteCv']);
    Route::delete('/candidat/diplomes/{id}', [CandidatController::class, 'deleteDiplome']);
    Route::delete('/candidat/formations/{id}', [CandidatController::class, 'deleteFormation']);
    Route::delete('/candidat/concours/{id}', [CandidatController::class, 'deleteConcours']);
    Route::delete('/candidat/communautes/{id}', [CandidatController::class, 'deleteCommunaute']);

    Route::get('/candidat/profile-elements', [ProfileController::class, 'setProfileElements']);

    Route::get('/liste_missions', [CandidatMissionController::class, 'index']); 
    Route::get('/show/{id}', [CandidatMissionController::class, 'show']); 
    Route::post('/start_application/{candidat_id}/{mission_id}', [CandidatureController::class, 'apply_job'])->middleware('throttle:ai');
    Route::post('/applications/{applicationId}/submit-step-one', [CandidatureController::class, 'submit_step_one'])->middleware('throttle:ai');
    Route::post('/applications/{applicationId}/finalize', [CandidatureController::class, 'finalize_assessment'])->middleware('throttle:ai');
    Route::get('/missions/{candidat}/myapplications', [CandidatureController::class, 'getApplications']);

    Route::post('/candidat/update/password', [CandidatController::class, 'updatePassword']);

    Route::get('/candidat/mission-offers/{id}', [CandidatMissionController::class, 'getMissionOffers']);
    Route::post('/candidat/mission-offers/{id}/respond', [CandidatMissionController::class, 'respond']);

    Route::get('/candidat/notifications', [NotificationController::class, 'index']);
    Route::patch('/candidat/notifications/mark-as-read', [NotificationController::class, 'markAsRead']);
    // Une seule notification (la réévaluation de rang se ferme sans marquer les autres comme lues)
    Route::patch('/candidat/notifications/{id}/read', [NotificationController::class, 'markOneAsRead']);

    Route::get('/candidat/notifications/unread', [NotificationController::class, 'unread']);
    Route::get('/candidat/my-confirmed-missions', [CandidatMissionController::class, 'myconfirmedmissions']);
    Route::get('/candidat/wallet', [WalletController::class, 'getWalletData']);
    Route::post('/candidat/withdraw', [WalletController::class, 'withdrawalRequest']);

    Route::resource('/open/courses', CourseCatalogueController::class)->only(['index']);
    Route::get('/get_modules/{course}', [CourseCatalogueController::class, 'getModules']);  
    Route::post('/candidat/formations/{id}/enroll', [CourseCatalogueController::class, 'enroll']);
    Route::get('/getCourse/{id}', [CourseWorkspaceController::class, 'getCourse']);
    Route::get('/candidat/formations/{course}/workspace-standard', [CourseWorkspaceController::class, 'showStandardWorkspace']);
    Route::post('/candidat/formations/lessons/complete', [CourseWorkspaceController::class, 'completeLesson']);
    Route::post('/candidat/modules/{moduleId}/submit-quiz', [CourseWorkspaceController::class, 'submitQuiz']);

    Route::get('final-exam-workspace/{courseId}', [CourseWorkspaceController::class, 'showFinalExamQuestions']);
    Route::post('final-exam/{courseId}/submit', [CourseWorkspaceController::class, 'submitFinalExam']);

    Route::post('logistics/access/{enrollment}', [CourseWorkspaceController::class, 'accesLogisticCourse']);

    // Soumission de l'examen par l'étudiant
    Route::post('/exam-sessions/start/{project}', [ExamSubmissionController::class, 'start']);
    Route::post('/exam-submissions/{projectId}', [ExamSubmissionController::class, 'submit']);

    Route::post('/exam-submissions/{projectId}/auto-submit', [ExamSubmissionController::class, 'autoSubmit']);
    
    Route::patch('/exam-sessions/{sessionId}/draft', [ExamSubmissionController::class, 'saveDraft']);
    Route::post('/exam-sessions/{sessionId}/mark-failed-empty', [ExamSubmissionController::class, 'markFailedEmpty']);
    Route::post('/exam-sessions/{sessionId}/retry', [ExamSubmissionController::class, 'retry']);
    
    // Suivi de l'état de soumission de l'étudiant
    Route::get('/exam-submissions/project/{courseId}', [ExamSubmissionController::class, 'getStudentSubmission']);

    Route::post('/upload-temp-file', [ExamSubmissionController::class, 'uploadTempFile'])->middleware('throttle:uploads');

    Route::get('/courses/my-learnings', [CourseCatalogueController::class, 'myLearnings']);

    Route::get('/candidate/inventory', [BadgeController::class, 'index']);
    Route::patch('/candidate/inventory/{badgeId}/equip', [BadgeController::class, 'toggleEquip']);

    Route::get('/missions/{missionId}/my-match-score', [MatchingMissionController::class, 'getMyMatchScoreForMission']);
    Route::get('/candidat/proposals', [CandidatProposalController::class, 'index']);
    // Réponse aux propositions depuis l'application (même règle que les liens de l'e-mail)
    Route::post('/candidat/proposals/{proposal}/accept', [CandidatProposalController::class, 'accept']);
    Route::post('/candidat/proposals/{proposal}/decline', [CandidatProposalController::class, 'decline']);
    // Solde et journal des jetons (lot J1)
    Route::get('/candidat/jetons', [JetonController::class, 'index']);
    // Achat d'un pack de jetons par KkiaPay (lot J2), fermé par défaut
    Route::post('/candidat/jetons/achats', [AchatJetonController::class, 'store']);
    // Révision : remet la vitalité à 100 contre des jetons (lot J3)
    Route::get('/candidat/revision', [RevisionController::class, 'etat']);
    Route::post('/candidat/revision', [RevisionController::class, 'commencer']);
    Route::post('/candidat/revision/{revision}/reponses', [RevisionController::class, 'repondre']);

});

Route::middleware(['auth:sanctum', 'role:ENTREPRISE', 'access.token'])->group(function() {
    Route::get('/entreprise/contact', [EntrepriseController::class, 'index']);
    Route::post('/entreprise/infos/{id}', [EntrepriseController::class, 'update'])->middleware('throttle:uploads');
    Route::post('/entreprise/contact/{id}', [EntrepriseController::class, 'updateContact']);
    Route::get('/showProfileCandidat/{id}', [CandidatController::class, 'showProfile']);
    Route::post('/missions/bulk-delete', [EntrepriseMissionController::class, 'bulkDelete']);
    Route::get('/missions/deactivate/{mission}', [EntrepriseMissionController::class, 'deactivate']);
    Route::get('/missions/close/{mission}', [EntrepriseMissionController::class, 'close']);
    Route::get('/missions/{mission}/applications', [EntrepriseMissionController::class, 'getApplications']);
    Route::post('/entreprise/update/password', [EntrepriseController::class, 'updatePassword']);
    Route::post('/entreprise/applications/{applicationId}/select', [EntrepriseMissionController::class, 'selectApplicants']);
    Route::get('/missions/closed', [EntrepriseMissionController::class, 'getclosedJobs']);
    Route::get('/entreprise/confirmed-applicants/{id}', [EntrepriseMissionController::class, 'getConfirmedApplicants']);
    Route::post('/entreprise/payments/initiate-kkiapay', [PaymentController::class, 'initiateKkiaPay']);
    Route::post('/entreprise/payments/lock_funds', [PaymentController::class, 'lockFunds']);
    Route::post('/entreprise/wallet/initiate-deposit', [PaymentController::class, 'initiateDeposit']);
    Route::resource('/missions', EntrepriseMissionController::class)->except(['create', 'edit']);
    Route::get('/index', [DashboardController::class, 'index']);
    Route::get('/transactions-history', [DashboardController::class, 'transactionsHistory']);

    Route::get('/missions/{mission}/suggested-candidates', [MatchingController::class, 'getSuggestedCandidates']);
    Route::get('/candidates/{candidateId}/full-profile', [MatchingController::class, 'getCandidateProfileForCompany']);

    Route::post('/offers/send-proposal-email', [MissionProposalController::class, 'sendProposalEmail']);

    // Liste des propositions d'une mission
    Route::get('/missions/{mission}/proposals', [MissionProposalController::class, 'indexForMission']);

    // Configuration de l'onboarding pour une proposition
    Route::post('/proposals/{proposal}/{application}/onboarding', [MissionProposalController::class, 'storeOnboarding']);

});

Route::middleware(['auth:sanctum', 'role:ADMIN', 'access.token'])->group(function() {
    // Annuaire complet des candidats (avec contacts) : réservé aux admins
    Route::get('/filter', [GeneralController::class, 'filter']);
    Route::get('/infoProfileCandidat/{id}', [ApplicantController::class, 'showProfile']);
    Route::post('/infoProfileCandidat/{id}/validate', [ApplicantController::class, 'validateProfile']);
    Route::get('/entreprises', [CompanyController::class, 'index']);
    Route::get('/entreprises/{id}/missions', [CompanyController::class, 'getMissionsEntreprise']);  
    Route::post('/mission-offers/{offer}/remind', [CompanyController::class, 'relancerOffre']);
    Route::get('/candidats/withdrawals', [AdminWalletController::class, 'getApplicantsPendingWithdrawals']);  
    Route::post('/candidats/updateWithdrawalStatus/{id}', [AdminWalletController::class, 'updateWithdrawalStatus']);  
    Route::resource('/courses', CourseController::class)->except(['create', 'edit']);
    Route::get('/getModules/{course}', [CourseController::class, 'getModules']);  
    Route::post('/storeModule', [CourseController::class, 'storeModule']);  
    Route::post('/editModule/{module}', [CourseController::class, 'editModule']);  
    Route::resource('/modules', ModuleController::class)->only(['show', 'destroy']);

    Route::get('final-exam-questions/{courseId}', [FinalExamQuestionController::class, 'index']);
    Route::get('getQuestions/{question}', [FinalExamQuestionController::class, 'show']);
    Route::post('final-exam-questions/{courseId}', [FinalExamQuestionController::class, 'store']);
    Route::post('update-question/{courseId}/{question}', [FinalExamQuestionController::class, 'update']);
    Route::delete('final-exam-questions/{courseId}/{question}', [FinalExamQuestionController::class, 'destroy']);
    Route::get('logistics/pending', [CourseValidationController::class, 'logisticEnrollment']);
    Route::post('logistics/validate/{id}', [CourseValidationController::class, 'validateStep']);

    // Liste / Récupération selon le cours
    Route::get('/exam-projects/course/{courseId}', [ExamProjectController::class, 'getByCourse']);
    
    // Création
    Route::post('/exam-projects/{courseId}', [ExamProjectController::class, 'store']);
    
    // Lecture d'un projet spécifique
    Route::get('/exam-projects/{id}', [ExamProjectController::class, 'show']);
    
    // Modification
    Route::post('/update-exam-project/{courseId}/{id}', [ExamProjectController::class, 'update']);
    
    // Suppression
    Route::delete('/exam-projects/{courseId}/{id}', [ExamProjectController::class, 'destroy']);

    // Récupération des soumissions pour un projet d'examen spécifique
    Route::get('/exam-submissions/{projectId}', [ExamProjectController::class, 'getSubmissions']);

    // Évaluation et notation d'une soumission
    Route::post('exam-submissions/{sessionId}/review', [ExamProjectController::class, 'review']);

    //Dashboard Admin
    Route::get('/dashboard/stats', [AdminDashboardController::class, 'stats']);

}); 