import { Layout } from "@/components/layout";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useListCategories, useCreateItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation, Link } from "wouter";
import { AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Loader2, Search, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const ETHIOPIAN_BANK_BRANCHES = [
  "Addis Ababa Main Branch",
  "Bole Branch",
  "Piassa Branch",
  "Megenagna Branch",
  "Kazanchis Branch",
  "Merkato Branch",
  "Gotera Branch",
  "Saris Branch",
  "Mexico Branch",
  "Lideta Branch"
];

const formSchema = z.object({
  type: z.enum(["lost", "found"]),
  categoryId: z.coerce.number().min(1, "Please select a category"),
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Please provide more details (at least 10 characters)"),
  location: z.string().min(2, "Location is required"),
  branch: z.string().min(2, "Please select a branch"),
  incidentDate: z.string().min(1, "Date is required"),
  color: z.string().optional(),
  brand: z.string().optional(),
  serialNumber: z.string().optional(),
  additionalDetails: z.string().optional(),
  reporterName: z.string().min(2, "Name is required"),
  reporterPhone: z.string().min(9, "Valid phone number is required"),
  reporterEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
  reporterAccountNumber: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Report() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isApproved, isLoading: userLoading } = useAuth();
  
  const [step, setStep] = useState(1);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const { data: categories } = useListCategories({ query: { queryKey: ["categories"] } });
  const createItem = useCreateItem();

  const urlParams = new URLSearchParams(window.location.search);
  const initialType = urlParams.get("type") === "found" ? "found" : "lost";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: initialType,
      categoryId: 0,
      title: "",
      description: "",
      location: "",
      branch: "",
      incidentDate: new Date().toISOString().split("T")[0],
      color: "",
      brand: "",
      serialNumber: "",
      additionalDetails: "",
      reporterName: user?.name || "",
      reporterPhone: user?.phone || "",
      reporterEmail: user?.email || "",
      reporterAccountNumber: "",
    },
  });

  if (userLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto mt-12">
          <Card className="border-t-4 border-t-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="text-amber-500 w-5 h-5" /> Authentication Required
              </CardTitle>
              <CardDescription>You must be logged in to report an item.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-6 text-muted-foreground">To prevent spam and maintain a secure environment, reporting lost or found items requires an approved user account.</p>
              <div className="flex gap-4">
                <Link href="/login">
                  <Button>Sign In</Button>
                </Link>
                <Link href="/register">
                  <Button variant="outline">Create Account</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  if (!isApproved) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto mt-12">
          <Card className="border-t-4 border-t-amber-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-700">
                <Clock className="w-5 h-5" /> Account Pending Approval
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Your account is currently awaiting administrator approval. You will be able to report items once your identity has been verified by the EthioBank internal team.
              </p>
              <p className="text-sm text-muted-foreground">
                This usually takes 1-2 business days. Thank you for your patience.
              </p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) {
      fieldsToValidate = ["type", "categoryId"];
    } else if (step === 2) {
      fieldsToValidate = ["title", "description", "location", "branch", "incidentDate"];
    }

    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      setStep((prev) => prev + 1);
      window.scrollTo(0, 0);
    }
  };

  const prevStep = () => {
    setStep((prev) => prev - 1);
    window.scrollTo(0, 0);
  };

  const onSubmit = (data: FormValues) => {
    createItem.mutate({ data }, {
      onSuccess: (response) => {
        setSubmittedId(response.id);
        setStep(4);
        toast({
          title: "Report submitted successfully",
          description: `Reference number: #${response.id}`,
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Failed to submit report",
          description: "Please try again later or contact support.",
        });
      }
    });
  };

  if (step === 4 && submittedId) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto flex flex-col items-center justify-center text-center py-16 px-4 bg-white rounded-2xl shadow-sm border mt-8">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Report Submitted Successfully</h1>
          <p className="text-lg text-muted-foreground mb-8">
            Thank you for your submission. Your reference number is:
          </p>
          <div className="bg-muted px-8 py-4 rounded-xl font-mono text-3xl font-bold tracking-widest text-primary mb-8 border border-primary/20">
            #{submittedId}
          </div>
          <p className="text-sm text-muted-foreground max-w-md mb-8">
            Please keep this reference number safe. You can use it to check the status of your report or provide it to bank staff for assistance.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => setLocation(`/items/${submittedId}`)}>
              View Item Details
            </Button>
            <Button variant="outline" onClick={() => setLocation("/")}>
              Return Home
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Report an Item</h1>
          <p className="text-muted-foreground">
            Follow the steps below to report a lost or found item. Provide as much detail as possible to help us match items accurately.
          </p>
        </div>

        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-muted rounded-full -z-10"></div>
          <div 
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary rounded-full -z-10 transition-all duration-300"
            style={{ width: `${((step - 1) / 2) * 100}%` }}
          ></div>
          
          {[
            { num: 1, label: "Category" },
            { num: 2, label: "Details" },
            { num: 3, label: "Contact Info" }
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center gap-2 bg-background px-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 transition-colors ${
                step > s.num 
                  ? "bg-primary border-primary text-primary-foreground" 
                  : step === s.num 
                    ? "bg-background border-primary text-primary" 
                    : "bg-background border-muted text-muted-foreground"
              }`}>
                {step > s.num ? <CheckCircle className="w-5 h-5" /> : s.num}
              </div>
              <span className={`text-xs font-semibold ${step >= s.num ? "text-foreground" : "text-muted-foreground"}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        <Card>
          <CardContent className="p-6 md:p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <div className={step === 1 ? "block" : "hidden"}>
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                    <Search className="w-6 h-6 text-primary" />
                    What are you reporting?
                  </h2>
                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Report Type</FormLabel>
                          <FormControl>
                            <div className="grid grid-cols-2 gap-4">
                              <label className={`
                                cursor-pointer flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all
                                ${field.value === 'lost' ? 'border-destructive bg-red-50 text-destructive' : 'border-muted hover:border-destructive/50'}
                              `}>
                                <input 
                                  type="radio" 
                                  className="sr-only" 
                                  {...field} 
                                  value="lost" 
                                  checked={field.value === 'lost'} 
                                />
                                <AlertTriangle className="w-10 h-10 mb-3" />
                                <span className="font-bold text-lg">I lost something</span>
                              </label>
                              <label className={`
                                cursor-pointer flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all
                                ${field.value === 'found' ? 'border-primary bg-blue-50 text-primary' : 'border-muted hover:border-primary/50'}
                              `}>
                                <input 
                                  type="radio" 
                                  className="sr-only" 
                                  {...field} 
                                  value="found" 
                                  checked={field.value === 'found'} 
                                />
                                <CheckCircle className="w-10 h-10 mb-3" />
                                <span className="font-bold text-lg">I found something</span>
                              </label>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Item Category</FormLabel>
                          <Select 
                            onValueChange={(val) => field.onChange(Number(val))} 
                            value={field.value ? field.value.toString() : ""}
                          >
                            <FormControl>
                              <SelectTrigger className="h-12 text-lg">
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categories?.map((cat) => (
                                <SelectItem key={cat.id} value={cat.id.toString()}>
                                  {cat.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className={step === 2 ? "block" : "hidden"}>
                  <h2 className="text-2xl font-bold mb-6">Item Details</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Brief Title</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Black Leather Wallet" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Detailed Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe the item, contents, distinguishing features..." 
                              className="min-h-[100px]"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="branch"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bank Branch</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select branch" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {ETHIOPIAN_BANK_BRANCHES.map((branch) => (
                                <SelectItem key={branch} value={branch}>
                                  {branch}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Specific Location</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. ATM area, Waiting lobby" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="incidentDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Incident</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="color"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary Color (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Black, Blue" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="brand"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Brand (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Samsung, Apple, Dell" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="serialNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Serial Number (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="For electronics or documents" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className={step === 3 ? "block" : "hidden"}>
                  <h2 className="text-2xl font-bold mb-6">Reporter Information</h2>
                  <p className="text-sm text-muted-foreground mb-6 -mt-4">
                    Your contact information will only be used to update you on this report and coordinate item return.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="reporterName"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your full name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="reporterPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. 0911000000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="reporterEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address (Optional)</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="For status updates" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="reporterAccountNumber"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>EthioBank Account Number (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="If you are a customer, helps verify identity quickly" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-6 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={prevStep}
                    disabled={step === 1 || createItem.isPending}
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>

                  {step < 3 ? (
                    <Button type="button" onClick={nextStep}>
                      Next Step
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      className="bg-primary hover:bg-primary/90"
                      disabled={createItem.isPending}
                    >
                      {createItem.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Submit Report
                      {!createItem.isPending && <CheckCircle className="w-4 h-4 ml-2" />}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}