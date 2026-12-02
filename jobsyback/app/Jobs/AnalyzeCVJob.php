<?php

namespace App\Jobs;

use App\Models\Candidat;
use App\Support\FichiersPrives;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Foundation\Queue\Queueable;
use App\Services\Cv\CVParserService;
use Illuminate\Support\Facades\Log;
use App\Models\CvDatas;
use App\Services\JetonService;

class AnalyzeCVJob implements ShouldQueue
{
    use Queueable;

    protected string $filePath;
    protected int $userId;

    public function __construct($filePath, $userId)
    {
        $this->filePath = $filePath;
        $this->userId = $userId;
    }

    public function handle(CVParserService $nlpService): void
    {
        $fullPath = Storage::disk(FichiersPrives::DISQUE)->path($this->filePath);
        $text = "";

        // --- ÉTAPE 1 : Tentative rapide avec Smalot ---
        try {
            $parser = new \Smalot\PdfParser\Parser();
            $pdf = $parser->parseFile($fullPath);
            $text = $pdf->getText();
        } catch (\Exception $e) {
            Log::warning("Smalot a échoué, passage à l'outil système.");
        }

        // --- ÉTAPE 2 : Si Smalot a renvoyé du vide ou très peu de texte ---
        // (Moins de 100 caractères pour un CV, c'est suspect)
        if (strlen(trim($text)) < 100) {
            // Binaire pdftotext (poppler / xpdf) configurable : PDFTOTEXT_PATH (ex. /usr/bin/pdftotext)
            $exePath = (string) config('services.pdftotext.path');

            if ($exePath !== '' && file_exists($exePath)) {
                $cmd = '"' . $exePath . '" ' . escapeshellarg($fullPath) . ' -';
                $text = shell_exec($cmd);
                Log::info("Extraction via pdftotext.exe effectuée.");
            }
        }

        // --- ÉTAPE 3 : Vérification finale et IA ---
        if (strlen(trim($text)) < 10) {
            Log::error("Impossible d'extraire du texte lisible pour l'user {$this->userId}");
            return;
        }

        // On nettoie le texte avant de l'envoyer à Groq
        $cleanText = iconv("UTF-8", "UTF-8//IGNORE", $text);
        
        $structuredData = $nlpService->parse($cleanText);

        if (!empty($structuredData)) {
            // Pas de contenu du CV dans les logs (données personnelles) : uniquement des compteurs
            Log::info('CV ANALYZED SUCCESS', [
                'candidat' => $this->userId,
                'skills' => count($structuredData['Skills'] ?? []),
                'education' => count($structuredData['Education'] ?? []),
                'experiences' => count($structuredData['Experiences'] ?? []),
            ]);

            $user = Candidat::find($this->userId);
            if ($user && is_array($structuredData)) {
                CvDatas::updateOrCreate(
                    ['candidat_id' => $this->userId],
                    [
                        'candidate_name' => $structuredData['Name'] ?? null,
                        'title'          => $structuredData['Title'] ?? null,
                        'skills'         => $structuredData['Skills'] ?? [],
                        'education'      => $structuredData['Education'] ?? [],
                        'other_certifications'      => $structuredData['OtherCertifications'] ?? [],
                        'experiences'      => $structuredData['Experiences'] ?? [],
                        'raw_ai_data'    => $structuredData
                    ]
                );

                processSkillsFromIA($user, $structuredData['Skills'] ?? []);
                // Bonus de bienvenue, une seule fois : la première révision est offerte (lot J1)
                app(JetonService::class)->crediter($user->id, 'bienvenue', "bienvenue:{$user->id}");
            }

            Log::info('INFORMATION SAVED', ['candidat' => $this->userId]);
            
        }
    }
}